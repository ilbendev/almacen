export type MovementType = 'entrada' | 'salida' | 'ajuste' | 'alta'

export interface Product {
  id: string
  name: string
  barcode: string
  categoryId: string | null
  unit: string
  quantity: number
  minStock: number
  location: string
  notes: string
  photoId: string | null
  createdAt: number
  updatedAt: number
}

export interface Category {
  id: string
  name: string
}

export interface Movement {
  id: string
  productId: string
  productName: string
  unit: string
  type: MovementType
  amount: number
  resultingQuantity: number
  note: string
  at: number
}

export interface PhotoRecord {
  id: string
  blob: Blob
}

/** Contenido completo de la base de datos, usado por la copia de seguridad. */
export interface Snapshot {
  products: Product[]
  categories: Category[]
  movements: Movement[]
  photos: PhotoRecord[]
}

export type StockStatus = 'ok' | 'low' | 'out'
