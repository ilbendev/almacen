import { describe, expect, it } from 'vitest'
import type { Snapshot } from '../../lib/types'
import { BACKUP_VERSION, BackupError, parseBackup, serializeBackup } from './backup'

const snapshot: Snapshot = {
  products: [
    {
      id: 'a',
      name: 'Agua',
      barcode: '123',
      categoryId: 'c',
      unit: 'cajas',
      quantity: 4,
      minStock: 2,
      location: 'E1',
      notes: '',
      photoId: 'p',
      createdAt: 1,
      updatedAt: 2,
    },
  ],
  categories: [{ id: 'c', name: 'Bebidas' }],
  movements: [
    {
      id: 'm',
      productId: 'a',
      productName: 'Agua',
      unit: 'cajas',
      type: 'alta',
      amount: 4,
      resultingQuantity: 4,
      note: 'producto nuevo',
      at: 3,
    },
  ],
  photos: [{ id: 'p', blob: new Blob(['abc'], { type: 'image/jpeg' }) }],
}

describe('copia de seguridad', () => {
  it('ida y vuelta conserva datos y fotos', async () => {
    const back = parseBackup(await serializeBackup(snapshot))
    expect(back.products).toEqual(snapshot.products)
    expect(back.categories).toEqual(snapshot.categories)
    expect(back.movements).toEqual(snapshot.movements)
    expect(back.photos[0]?.blob.size).toBe(3)
    expect(back.photos[0]?.blob.type).toBe('image/jpeg')
  })

  it('rechaza JSON roto y archivos de otra app', () => {
    expect(() => parseBackup('no es json')).toThrow(BackupError)
    expect(() => parseBackup('{"app":"otra"}')).toThrow(BackupError)
  })

  it('rechaza una versión más nueva', () => {
    const text = JSON.stringify({ app: 'almacen', version: BACKUP_VERSION + 1 })
    expect(() => parseBackup(text)).toThrow(/versión más nueva/)
  })

  it('rechaza datos mal formados antes de devolver nada', async () => {
    const file = JSON.parse(await serializeBackup(snapshot)) as {
      products: { quantity: unknown }[]
    }
    const first = file.products[0]
    if (first) first.quantity = 'mucho'
    expect(() => parseBackup(JSON.stringify(file))).toThrow(BackupError)
  })
})
