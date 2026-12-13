import { t, type MessageKey } from '../../i18n'
import type {
  Category,
  Movement,
  MovementType,
  PhotoRecord,
  Product,
  Snapshot,
} from '../../lib/types'

export const BACKUP_VERSION = 1

interface BackupFile {
  app: 'almacen'
  version: number
  exportedAt: number
  products: Product[]
  categories: Category[]
  movements: Movement[]
  photos: { id: string; type: string; data: string }[]
}

export class BackupError extends Error {}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => {
      reject(new BackupError(t('error.photoRead')))
    }
    reader.readAsDataURL(blob)
  })
}

function base64ToBlob(data: string, type: string): Blob {
  const bin = atob(data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

export async function serializeBackup(snapshot: Snapshot, now = Date.now()): Promise<string> {
  const photos = await Promise.all(
    snapshot.photos.map(async (p) => ({
      id: p.id,
      type: p.blob.type || 'image/jpeg',
      data: await blobToBase64(p.blob),
    })),
  )
  const file: BackupFile = {
    app: 'almacen',
    version: BACKUP_VERSION,
    exportedAt: now,
    products: snapshot.products,
    categories: snapshot.categories,
    movements: snapshot.movements,
    photos,
  }
  return JSON.stringify(file)
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const MOVEMENT_TYPES: readonly string[] = [
  'entrada',
  'salida',
  'ajuste',
  'alta',
] satisfies MovementType[]

function list(value: unknown, error: MessageKey): Obj[] {
  if (!Array.isArray(value) || !value.every(isObj)) throw new BackupError(t(error))
  return value
}

function product(o: Obj): Product {
  if (
    !isStr(o.id) ||
    !isStr(o.name) ||
    !isStr(o.barcode) ||
    !isStr(o.unit) ||
    !isStr(o.location) ||
    !isStr(o.notes) ||
    !isNum(o.quantity) ||
    !isNum(o.minStock) ||
    !isNum(o.createdAt) ||
    !isNum(o.updatedAt) ||
    !(o.categoryId === null || isStr(o.categoryId)) ||
    !(o.photoId === null || isStr(o.photoId))
  ) {
    throw new BackupError(t('error.badProduct'))
  }
  return {
    id: o.id,
    name: o.name,
    barcode: o.barcode,
    categoryId: o.categoryId,
    unit: o.unit,
    quantity: o.quantity,
    minStock: o.minStock,
    location: o.location,
    notes: o.notes,
    photoId: o.photoId,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  }
}

function category(o: Obj): Category {
  if (!isStr(o.id) || !isStr(o.name)) throw new BackupError(t('error.badCategory'))
  return { id: o.id, name: o.name }
}

function movement(o: Obj): Movement {
  if (
    !isStr(o.id) ||
    !isStr(o.productId) ||
    !isStr(o.productName) ||
    !isStr(o.unit) ||
    !isStr(o.type) ||
    !MOVEMENT_TYPES.includes(o.type) ||
    !isNum(o.amount) ||
    !isNum(o.resultingQuantity) ||
    !isStr(o.note) ||
    !isNum(o.at)
  ) {
    throw new BackupError(t('error.badMovement'))
  }
  return {
    id: o.id,
    productId: o.productId,
    productName: o.productName,
    unit: o.unit,
    type: o.type as MovementType,
    amount: o.amount,
    resultingQuantity: o.resultingQuantity,
    note: o.note,
    at: o.at,
  }
}

function photo(o: Obj): PhotoRecord {
  if (!isStr(o.id) || !isStr(o.type) || !isStr(o.data)) {
    throw new BackupError(t('error.badPhoto'))
  }
  try {
    return { id: o.id, blob: base64ToBlob(o.data, o.type) }
  } catch {
    throw new BackupError(t('error.damagedPhoto'))
  }
}

/** Valida todo el archivo antes de devolver nada; si algo falla, la base de datos no se toca. */
export function parseBackup(text: string): Snapshot {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError(t('error.notBackup'))
  }
  if (!isObj(raw) || raw.app !== 'almacen') throw new BackupError(t('error.notAlmacen'))
  if (!isNum(raw.version) || raw.version > BACKUP_VERSION) {
    throw new BackupError(t('error.newerBackup'))
  }
  const snapshot: Snapshot = {
    products: list(raw.products, 'error.invalidProducts').map(product),
    categories: list(raw.categories, 'error.invalidCategories').map(category),
    movements: list(raw.movements, 'error.invalidMovements').map(movement),
    photos: list(raw.photos, 'error.invalidPhotos').map(photo),
  }
  return snapshot
}
