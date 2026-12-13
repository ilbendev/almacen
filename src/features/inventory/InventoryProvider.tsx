import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { newId } from '../../lib/id'
import { DuplicateBarcodeError, DuplicateCategoryError } from './errors'
import type { Repository } from '../../lib/repository'
import type { Category, Movement, MovementType, Product, Snapshot } from '../../lib/types'

export interface ProductInput {
  name: string
  barcode: string
  categoryId: string | null
  unit: string
  quantity: number
  minStock: number
  location: string
  notes: string
}

/** `undefined`: dejar la foto como está · `null`: quitarla · `Blob`: foto nueva. */
export type PhotoChange = Blob | null | undefined

export type LoadStatus = 'loading' | 'ready' | 'error'

interface InventoryValue {
  repo: Repository
  status: LoadStatus
  products: Product[]
  categories: Category[]
  movements: Movement[]
  /** Cantidad que se ve en pantalla: la guardada más los toques pendientes de guardar. */
  quantityOf: (product: Product) => number
  bump: (productId: string, delta: number) => void
  /** Entrada o salida de una cantidad cualquiera, guardada al momento. */
  moveBy: (productId: string, delta: number, note?: string) => Promise<number>
  saveProduct: (id: string | null, input: ProductInput, photo: PhotoChange) => Promise<Product>
  assignBarcode: (productId: string, barcode: string) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  addCategory: (name: string) => Promise<Category>
  renameCategory: (id: string, name: string) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  restore: (snapshot: Snapshot) => Promise<void>
}

const InventoryContext = createContext<InventoryValue | null>(null)

interface Props {
  repo: Repository
  children: ReactNode
  /** Pausa tras el último toque antes de guardar el movimiento agrupado. */
  debounceMs?: number
}

export function InventoryProvider({ repo, children, debounceMs = 900 }: Props) {
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [movements, setMovements] = useState<Movement[]>([])
  const [pending, setPending] = useState<Record<string, number>>({})
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const deltas = useRef(new Map<string, number>())
  // Todas las escrituras pasan por esta cola para que dos cambios seguidos no se pisen.
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const refresh = useCallback(async () => {
    const [p, c, m] = await Promise.all([
      repo.listProducts(),
      repo.listCategories(),
      repo.listMovements(),
    ])
    setProducts(p)
    setCategories(c)
    setMovements(m)
  }, [repo])

  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(job, job)
    queue.current = run.catch(() => undefined)
    return run
  }, [])

  useEffect(() => {
    let cancelled = false
    // Cargar los datos al montar es sincronizar con un sistema externo (IndexedDB).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().then(
      () => {
        if (!cancelled) setStatus('ready')
      },
      () => {
        if (!cancelled) setStatus('error')
      },
    )
    return () => {
      cancelled = true
    }
  }, [refresh])

  const writeStock = useCallback(
    (productId: string, delta: number, note: string) =>
      enqueue(async () => {
        const current = await repo.getProduct(productId)
        if (!current) return 0
        const next = Math.max(0, current.quantity + delta)
        const real = next - current.quantity
        if (real === 0) return 0
        const type: MovementType = real > 0 ? 'entrada' : 'salida'
        await repo.saveStockChange(
          { ...current, quantity: next, updatedAt: Date.now() },
          movementFor(current, type, Math.abs(real), next, note),
        )
        await refresh()
        return real
      }),
    [enqueue, refresh, repo],
  )

  const flush = useCallback(
    async (id: string) => {
      const timer = timers.current.get(id)
      if (timer) clearTimeout(timer)
      timers.current.delete(id)
      const delta = deltas.current.get(id) ?? 0
      deltas.current.delete(id)
      if (delta !== 0) await writeStock(id, delta, '')
      setPending((prev) => {
        return Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id))
      })
    },
    [writeStock],
  )

  const flushAll = useCallback(() => {
    for (const id of [...deltas.current.keys()]) void flush(id)
  }, [flush])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushAll()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [flushAll])

  const quantityOf = useCallback(
    (product: Product) => Math.max(0, product.quantity + (pending[product.id] ?? 0)),
    [pending],
  )

  const bump = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId)
      if (!product) return
      const shown = Math.max(0, product.quantity + (deltas.current.get(productId) ?? 0))
      if (delta < 0 && shown <= 0) return
      const total = (deltas.current.get(productId) ?? 0) + delta
      deltas.current.set(productId, total)
      setPending((prev) => ({ ...prev, [productId]: total }))
      const old = timers.current.get(productId)
      if (old) clearTimeout(old)
      timers.current.set(
        productId,
        setTimeout(() => void flush(productId), debounceMs),
      )
    },
    [debounceMs, flush, products],
  )

  const moveBy = useCallback(
    async (productId: string, delta: number, note = '') => {
      await flush(productId)
      return writeStock(productId, delta, note)
    },
    [flush, writeStock],
  )

  const saveProduct = useCallback(
    async (id: string | null, input: ProductInput, photo: PhotoChange) => {
      if (id) await flush(id)
      return enqueue(async () => {
        const all = await repo.listProducts()
        const barcode = input.barcode.trim()
        const dup = barcode ? all.find((p) => p.barcode === barcode && p.id !== id) : undefined
        if (dup) throw new DuplicateBarcodeError(dup)

        const existing = id ? all.find((p) => p.id === id) : undefined
        const now = Date.now()
        let photoId = existing?.photoId ?? null
        if (photo instanceof Blob) {
          const fresh = newId()
          await repo.savePhoto(fresh, photo)
          if (photoId) await repo.deletePhoto(photoId)
          photoId = fresh
        } else if (photo === null && photoId) {
          await repo.deletePhoto(photoId)
          photoId = null
        }

        const saved: Product = {
          ...input,
          name: input.name.trim(),
          barcode,
          id: existing?.id ?? newId(),
          photoId,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        }
        if (existing) {
          if (saved.quantity !== existing.quantity) {
            await repo.saveStockChange(
              saved,
              movementFor(
                saved,
                'ajuste',
                Math.abs(saved.quantity - existing.quantity),
                saved.quantity,
                `antes ${existing.quantity}`,
              ),
            )
          } else {
            await repo.saveProduct(saved)
          }
        } else if (saved.quantity > 0) {
          await repo.saveStockChange(
            saved,
            movementFor(saved, 'alta', saved.quantity, saved.quantity, 'producto nuevo'),
          )
        } else {
          await repo.saveProduct(saved)
        }
        await refresh()
        return saved
      })
    },
    [enqueue, flush, refresh, repo],
  )

  const assignBarcode = useCallback(
    (productId: string, barcode: string) =>
      enqueue(async () => {
        const all = await repo.listProducts()
        const dup = all.find((p) => p.barcode === barcode && p.id !== productId)
        if (dup) throw new DuplicateBarcodeError(dup)
        const current = all.find((p) => p.id === productId)
        if (!current) return
        await repo.saveProduct({ ...current, barcode, updatedAt: Date.now() })
        await refresh()
      }),
    [enqueue, refresh, repo],
  )

  const deleteProduct = useCallback(
    async (id: string) => {
      await flush(id)
      await enqueue(async () => {
        const current = await repo.getProduct(id)
        if (current?.photoId) await repo.deletePhoto(current.photoId)
        await repo.deleteProduct(id)
        await refresh()
      })
    },
    [enqueue, flush, refresh, repo],
  )

  const addCategory = useCallback(
    (name: string) =>
      enqueue(async () => {
        const clean = name.trim()
        const all = await repo.listCategories()
        if (all.some((c) => sameName(c.name, clean))) throw new DuplicateCategoryError()
        const created: Category = { id: newId(), name: clean }
        await repo.saveCategory(created)
        await refresh()
        return created
      }),
    [enqueue, refresh, repo],
  )

  const renameCategory = useCallback(
    (id: string, name: string) =>
      enqueue(async () => {
        const clean = name.trim()
        const all = await repo.listCategories()
        if (all.some((c) => c.id !== id && sameName(c.name, clean)))
          throw new DuplicateCategoryError()
        await repo.saveCategory({ id, name: clean })
        await refresh()
      }),
    [enqueue, refresh, repo],
  )

  const deleteCategory = useCallback(
    (id: string) =>
      enqueue(async () => {
        await repo.deleteCategory(id)
        await refresh()
      }),
    [enqueue, refresh, repo],
  )

  const restore = useCallback(
    async (snapshot: Snapshot) => {
      for (const t of timers.current.values()) clearTimeout(t)
      timers.current.clear()
      deltas.current.clear()
      setPending({})
      await enqueue(async () => {
        await repo.replaceAll(snapshot)
        await refresh()
      })
    },
    [enqueue, refresh, repo],
  )

  const value = useMemo<InventoryValue>(
    () => ({
      repo,
      status,
      products,
      categories,
      movements,
      quantityOf,
      bump,
      moveBy,
      saveProduct,
      assignBarcode,
      deleteProduct,
      addCategory,
      renameCategory,
      deleteCategory,
      restore,
    }),
    [
      repo,
      status,
      products,
      categories,
      movements,
      quantityOf,
      bump,
      moveBy,
      saveProduct,
      assignBarcode,
      deleteProduct,
      addCategory,
      renameCategory,
      deleteCategory,
      restore,
    ],
  )

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>
}

function sameName(a: string, b: string): boolean {
  return a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0
}

function movementFor(
  product: Product,
  type: MovementType,
  amount: number,
  resultingQuantity: number,
  note: string,
): Movement {
  return {
    id: newId(),
    productId: product.id,
    productName: product.name,
    unit: product.unit,
    type,
    amount,
    resultingQuantity,
    note,
    at: Date.now(),
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInventory(): InventoryValue {
  const ctx = useContext(InventoryContext)
  if (!ctx) throw new Error('useInventory debe usarse dentro de InventoryProvider')
  return ctx
}
