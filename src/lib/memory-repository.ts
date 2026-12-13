import type { Repository } from './repository'
import type { Category, Movement, Product, Snapshot } from './types'

export class MemoryRepository implements Repository {
  private products = new Map<string, Product>()
  private categories = new Map<string, Category>()
  private movements: Movement[] = []
  private photos = new Map<string, Blob>()

  listProducts(): Promise<Product[]> {
    return Promise.resolve([...this.products.values()].map((p) => ({ ...p })))
  }

  getProduct(id: string): Promise<Product | undefined> {
    const p = this.products.get(id)
    return Promise.resolve(p && { ...p })
  }

  saveProduct(product: Product): Promise<void> {
    this.products.set(product.id, { ...product })
    return Promise.resolve()
  }

  deleteProduct(id: string): Promise<void> {
    this.products.delete(id)
    return Promise.resolve()
  }

  listCategories(): Promise<Category[]> {
    return Promise.resolve([...this.categories.values()].map((c) => ({ ...c })))
  }

  saveCategory(category: Category): Promise<void> {
    this.categories.set(category.id, { ...category })
    return Promise.resolve()
  }

  deleteCategory(id: string): Promise<void> {
    this.categories.delete(id)
    for (const p of this.products.values()) {
      if (p.categoryId === id) p.categoryId = null
    }
    return Promise.resolve()
  }

  listMovements(): Promise<Movement[]> {
    return Promise.resolve(sortMovements(this.movements))
  }

  saveStockChange(product: Product, movement: Movement): Promise<void> {
    this.products.set(product.id, { ...product })
    this.movements.push({ ...movement })
    return Promise.resolve()
  }

  getPhoto(id: string): Promise<Blob | undefined> {
    return Promise.resolve(this.photos.get(id))
  }

  savePhoto(id: string, blob: Blob): Promise<void> {
    this.photos.set(id, blob)
    return Promise.resolve()
  }

  deletePhoto(id: string): Promise<void> {
    this.photos.delete(id)
    return Promise.resolve()
  }

  async exportAll(): Promise<Snapshot> {
    return {
      products: await this.listProducts(),
      categories: await this.listCategories(),
      movements: await this.listMovements(),
      photos: [...this.photos].map(([id, blob]) => ({ id, blob })),
    }
  }

  replaceAll(snapshot: Snapshot): Promise<void> {
    this.products = new Map(snapshot.products.map((p) => [p.id, { ...p }]))
    this.categories = new Map(snapshot.categories.map((c) => [c.id, { ...c }]))
    this.movements = snapshot.movements.map((m) => ({ ...m }))
    this.photos = new Map(snapshot.photos.map((p) => [p.id, p.blob]))
    return Promise.resolve()
  }
}

export function sortMovements(list: Movement[]): Movement[] {
  return list.map((m) => ({ ...m })).sort((a, b) => b.at - a.at)
}
