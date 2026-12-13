import type { Repository } from '../lib/repository'
import type { Category, Movement, Product, Snapshot } from '../lib/types'
import { AlmacenDB } from './schema'

export class DexieRepository implements Repository {
  constructor(private readonly db: AlmacenDB = new AlmacenDB()) {}

  listProducts(): Promise<Product[]> {
    return this.db.products.toArray()
  }

  getProduct(id: string): Promise<Product | undefined> {
    return this.db.products.get(id)
  }

  async saveProduct(product: Product): Promise<void> {
    await this.db.products.put(product)
  }

  async deleteProduct(id: string): Promise<void> {
    await this.db.products.delete(id)
  }

  listCategories(): Promise<Category[]> {
    return this.db.categories.toArray()
  }

  async saveCategory(category: Category): Promise<void> {
    await this.db.categories.put(category)
  }

  async deleteCategory(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.categories, this.db.products, async () => {
      await this.db.categories.delete(id)
      await this.db.products.where('categoryId').equals(id).modify({ categoryId: null })
    })
  }

  listMovements(): Promise<Movement[]> {
    return this.db.movements.orderBy('at').reverse().toArray()
  }

  async saveStockChange(product: Product, movement: Movement): Promise<void> {
    await this.db.transaction('rw', this.db.products, this.db.movements, async () => {
      await this.db.products.put(product)
      await this.db.movements.put(movement)
    })
  }

  async getPhoto(id: string): Promise<Blob | undefined> {
    return (await this.db.photos.get(id))?.blob
  }

  async savePhoto(id: string, blob: Blob): Promise<void> {
    await this.db.photos.put({ id, blob })
  }

  async deletePhoto(id: string): Promise<void> {
    await this.db.photos.delete(id)
  }

  async exportAll(): Promise<Snapshot> {
    return this.db.transaction(
      'r',
      [this.db.products, this.db.categories, this.db.movements, this.db.photos],
      async () => ({
        products: await this.db.products.toArray(),
        categories: await this.db.categories.toArray(),
        movements: await this.db.movements.orderBy('at').reverse().toArray(),
        photos: await this.db.photos.toArray(),
      }),
    )
  }

  async replaceAll(snapshot: Snapshot): Promise<void> {
    const { products, categories, movements, photos } = this.db
    await this.db.transaction('rw', [products, categories, movements, photos], async () => {
      await Promise.all([products.clear(), categories.clear(), movements.clear(), photos.clear()])
      await products.bulkPut(snapshot.products)
      await categories.bulkPut(snapshot.categories)
      await movements.bulkPut(snapshot.movements)
      await photos.bulkPut(snapshot.photos)
    })
  }
}
