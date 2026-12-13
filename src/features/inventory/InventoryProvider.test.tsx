import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRepository } from '../../lib/memory-repository'
import { InventoryProvider, useInventory, type ProductInput } from './InventoryProvider'
import { DuplicateBarcodeError } from './errors'

const input = (over: Partial<ProductInput> = {}): ProductInput => ({
  name: 'Agua',
  barcode: '',
  categoryId: null,
  unit: 'unidades',
  quantity: 10,
  minStock: 0,
  location: '',
  notes: '',
  ...over,
})

type Api = ReturnType<typeof useInventory>
function setup(repo = new MemoryRepository()) {
  const ref: { current: Api | null } = { current: null }
  function Probe() {
    ref.current = useInventory()
    return <p>{ref.current.status}</p>
  }
  render(
    <InventoryProvider repo={repo} debounceMs={900}>
      <Probe />
    </InventoryProvider>,
  )
  const api = () => {
    if (!ref.current) throw new Error('sin contexto')
    return ref.current
  }
  return { repo, api }
}

describe('InventoryProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('crear un producto con stock deja un movimiento de alta', async () => {
    const { repo, api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    await act(async () => {
      await api().saveProduct(null, input(), undefined)
    })
    const moves = await repo.listMovements()
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({ type: 'alta', amount: 10, resultingQuantity: 10 })
  })

  it('cinco toques en + seguidos guardan un único +5', async () => {
    const { repo, api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    let id = ''
    await act(async () => {
      id = (await api().saveProduct(null, input(), undefined)).id
    })
    act(() => {
      for (let i = 0; i < 5; i++) api().bump(id, 1)
    })
    const product = api().products.find((p) => p.id === id)
    expect(product && api().quantityOf(product)).toBe(15)
    expect(await repo.listMovements()).toHaveLength(1) // solo el alta, aún sin guardar el +5

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    const moves = await repo.listMovements()
    expect(moves).toHaveLength(2)
    expect(moves[0]).toMatchObject({ type: 'entrada', amount: 5, resultingQuantity: 15 })
    expect((await repo.getProduct(id))?.quantity).toBe(15)
  })

  it('no baja de 0 y no registra salidas imposibles', async () => {
    const { repo, api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    let id = ''
    await act(async () => {
      id = (await api().saveProduct(null, input({ quantity: 1 }), undefined)).id
    })
    let real = 0
    await act(async () => {
      real = await api().moveBy(id, -5)
    })
    expect(real).toBe(-1)
    await act(async () => {
      real = await api().moveBy(id, -5)
    })
    expect(real).toBe(0)
    expect((await repo.getProduct(id))?.quantity).toBe(0)
    expect(await repo.listMovements()).toHaveLength(2) // alta + una salida
  })

  it('cambiar la cantidad al editar deja un ajuste', async () => {
    const { repo, api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    let id = ''
    await act(async () => {
      id = (await api().saveProduct(null, input(), undefined)).id
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5)
      await api().saveProduct(id, input({ quantity: 7 }), undefined)
    })
    expect((await repo.listMovements())[0]).toMatchObject({ type: 'ajuste', resultingQuantity: 7 })
  })

  it('no admite dos productos con el mismo código', async () => {
    const { api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    await act(async () => {
      await api().saveProduct(null, input({ barcode: '999' }), undefined)
    })
    await expect(
      act(async () => {
        await api().saveProduct(null, input({ name: 'Otro', barcode: '999' }), undefined)
      }),
    ).rejects.toBeInstanceOf(DuplicateBarcodeError)
  })

  it('guarda la foto aparte y el producto solo guarda su id; quitarla la borra', async () => {
    const { repo, api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    let id = ''
    await act(async () => {
      id = (await api().saveProduct(null, input(), new Blob(['img'], { type: 'image/jpeg' }))).id
    })
    const photoId = (await repo.getProduct(id))?.photoId
    expect(photoId).toBeTruthy()
    expect(await repo.getPhoto(photoId ?? '')).toBeDefined()
    await act(async () => {
      await api().saveProduct(id, input(), null)
    })
    expect(await repo.getPhoto(photoId ?? '')).toBeUndefined()
    expect((await repo.getProduct(id))?.photoId).toBeNull()
  })

  it('borrar una categoría deja sin categoría a sus productos', async () => {
    const { api } = setup()
    await waitFor(() => {
      expect(screen.getByText('ready')).toBeInTheDocument()
    })
    let catId = ''
    await act(async () => {
      catId = (await api().addCategory('Bebidas')).id
      await api().saveProduct(null, input({ categoryId: catId }), undefined)
    })
    await act(async () => {
      await api().deleteCategory(catId)
    })
    expect(api().categories).toHaveLength(0)
    expect(api().products[0]?.categoryId).toBeNull()
  })
})
