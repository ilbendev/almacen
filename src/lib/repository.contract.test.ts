import { beforeEach, describe, expect, it } from 'vitest'
import { DexieRepository } from '../db/dexie-repository'
import { AlmacenDB } from '../db/schema'
import { MemoryRepository } from './memory-repository'
import type { Repository } from './repository'
import type { Movement, Product } from './types'

const product = (id: string, over: Partial<Product> = {}): Product => ({
  id,
  name: id,
  barcode: '',
  categoryId: null,
  unit: 'unidades',
  quantity: 1,
  minStock: 0,
  location: '',
  notes: '',
  photoId: null,
  createdAt: 1,
  updatedAt: 1,
  ...over,
})
const movement = (id: string, productId: string, at: number): Movement => ({
  id,
  productId,
  productName: productId,
  unit: 'unidades',
  type: 'entrada',
  amount: 1,
  resultingQuantity: 1,
  note: '',
  at,
})

let counter = 0
const implementations: [string, () => Repository][] = [
  ['memoria', () => new MemoryRepository()],
  ['IndexedDB', () => new DexieRepository(new AlmacenDB(`test-${String(counter++)}`))],
]

describe.each(implementations)('contrato del repositorio (%s)', (_name, make) => {
  let repo: Repository
  beforeEach(() => {
    repo = make()
  })

  it('guarda, lee y borra productos', async () => {
    await repo.saveProduct(product('a'))
    await repo.saveProduct(product('b', { name: 'B' }))
    expect((await repo.listProducts()).map((p) => p.id).sort()).toEqual(['a', 'b'])
    expect((await repo.getProduct('b'))?.name).toBe('B')
    await repo.deleteProduct('a')
    expect(await repo.getProduct('a')).toBeUndefined()
  })

  it('al borrar una categoría deja sin categoría a sus productos', async () => {
    await repo.saveCategory({ id: 'c1', name: 'Bebidas' })
    await repo.saveProduct(product('a', { categoryId: 'c1' }))
    await repo.saveProduct(product('b', { categoryId: null }))
    await repo.deleteCategory('c1')
    expect(await repo.listCategories()).toEqual([])
    expect((await repo.getProduct('a'))?.categoryId).toBeNull()
  })

  it('guarda producto y movimiento juntos, y lista los movimientos de nuevo a antiguo', async () => {
    await repo.saveStockChange(product('a', { quantity: 3 }), movement('m1', 'a', 100))
    await repo.saveStockChange(product('a', { quantity: 4 }), movement('m2', 'a', 200))
    expect((await repo.getProduct('a'))?.quantity).toBe(4)
    expect((await repo.listMovements()).map((m) => m.id)).toEqual(['m2', 'm1'])
  })

  it('guarda fotos aparte del producto', async () => {
    await repo.savePhoto('p1', new Blob(['hola'], { type: 'image/jpeg' }))
    expect(await repo.getPhoto('p1')).toBeDefined()
    await repo.deletePhoto('p1')
    expect(await repo.getPhoto('p1')).toBeUndefined()
  })

  it('exporta todo y lo restaura sustituyendo el contenido', async () => {
    await repo.saveCategory({ id: 'c1', name: 'X' })
    await repo.saveStockChange(product('a'), movement('m1', 'a', 1))
    await repo.savePhoto('p1', new Blob(['x']))
    const snap = await repo.exportAll()

    await repo.saveProduct(product('otro'))
    await repo.replaceAll(snap)
    expect((await repo.listProducts()).map((p) => p.id)).toEqual(['a'])
    expect(await repo.listCategories()).toHaveLength(1)
    expect(await repo.listMovements()).toHaveLength(1)
    expect(await repo.getPhoto('p1')).toBeDefined()
  })
})
