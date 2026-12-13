import type { Category, Movement, Product, Snapshot } from './types'

/**
 * Capa de almacenamiento. La app solo habla con esta interfaz; hay una
 * implementación en IndexedDB (Dexie) y otra en memoria, y ambas pasan
 * los mismos tests de contrato.
 */
export interface Repository {
  listProducts(): Promise<Product[]>
  getProduct(id: string): Promise<Product | undefined>
  saveProduct(product: Product): Promise<void>
  deleteProduct(id: string): Promise<void>

  listCategories(): Promise<Category[]>
  saveCategory(category: Category): Promise<void>
  /** Borra la categoría y deja sin categoría a sus productos. */
  deleteCategory(id: string): Promise<void>

  /** Movimientos de más reciente a más antiguo. */
  listMovements(): Promise<Movement[]>
  /** Guarda el producto y su movimiento como una sola operación. */
  saveStockChange(product: Product, movement: Movement): Promise<void>

  getPhoto(id: string): Promise<Blob | undefined>
  savePhoto(id: string, blob: Blob): Promise<void>
  deletePhoto(id: string): Promise<void>

  exportAll(): Promise<Snapshot>
  /** Sustituye todo el contenido: una operación por tabla. */
  replaceAll(snapshot: Snapshot): Promise<void>
}
