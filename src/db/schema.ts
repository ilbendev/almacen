import Dexie, { type EntityTable } from 'dexie'
import type { Category, Movement, PhotoRecord, Product } from '../lib/types'

export class AlmacenDB extends Dexie {
  products!: EntityTable<Product, 'id'>
  categories!: EntityTable<Category, 'id'>
  movements!: EntityTable<Movement, 'id'>
  photos!: EntityTable<PhotoRecord, 'id'>

  constructor(name = 'almacen') {
    super(name)
    this.version(1).stores({
      products: 'id, barcode, categoryId, name',
      categories: 'id, name',
      movements: 'id, productId, at',
      photos: 'id',
    })
  }
}
