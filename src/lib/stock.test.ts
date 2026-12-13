import { describe, expect, it } from 'vitest'
import { dayLabel, normalize, parseNumber } from './format'
import { matchesQuery, restockList, restockText, stockStatus, suggestedOrder } from './stock'
import type { Product } from './types'

const product = (over: Partial<Product>): Product => ({
  id: 'x',
  name: 'Producto',
  barcode: '',
  categoryId: null,
  unit: 'unidades',
  quantity: 0,
  minStock: 0,
  location: '',
  notes: '',
  photoId: null,
  createdAt: 0,
  updatedAt: 0,
  ...over,
})

describe('stockStatus', () => {
  it('agotado a 0', () => {
    expect(stockStatus(0, 5)).toBe('out')
  })
  it('queda poco en el mínimo o por debajo', () => {
    expect(stockStatus(5, 5)).toBe('low')
    expect(stockStatus(3, 5)).toBe('low')
  })
  it('bien por encima del mínimo o sin mínimo', () => {
    expect(stockStatus(6, 5)).toBe('ok')
    expect(stockStatus(1, 0)).toBe('ok')
  })
})

describe('suggestedOrder', () => {
  it('llega al doble del mínimo', () => {
    expect(suggestedOrder(2, 5)).toBe(8)
    expect(suggestedOrder(20, 5)).toBe(0)
  })
})

describe('búsqueda', () => {
  it('ignora mayúsculas y acentos', () => {
    expect(normalize('  ÁGUA Mineral ')).toBe('agua mineral')
    const p = product({ name: 'Café molido' })
    expect(matchesQuery(p, '', 'CAFE')).toBe(true)
    expect(matchesQuery(p, '', 'té')).toBe(false)
  })
  it('busca también en código, ubicación y categoría', () => {
    const p = product({ barcode: '84123', location: 'Estantería 2' })
    expect(matchesQuery(p, 'Bebidas', '84123')).toBe(true)
    expect(matchesQuery(p, 'Bebidas', 'estanteria')).toBe(true)
    expect(matchesQuery(p, 'Bebidas', 'bebidas')).toBe(true)
  })
})

describe('reponer', () => {
  const list = [
    product({ id: 'a', name: 'Zumo', quantity: 2, minStock: 5 }),
    product({ id: 'b', name: 'Agua', quantity: 0, minStock: 5 }),
    product({ id: 'c', name: 'Pan', quantity: 50, minStock: 5 }),
  ]
  it('primero agotados, luego por nombre, sin los que están bien', () => {
    const lines = restockList(list, (p) => p.quantity)
    expect(lines.map((l) => l.product.id)).toEqual(['b', 'a'])
  })
  it('genera el texto del pedido', () => {
    const text = restockText(restockList(list, (p) => p.quantity))
    expect(text).toBe(
      'Pedido para el almacén:\n- Agua: quedan 0 unidades (pedir unas 10)\n- Zumo: quedan 2 unidades (pedir unas 8)',
    )
  })
})

describe('formato', () => {
  it('parsea comas y rechaza basura', () => {
    expect(parseNumber('1,5')).toBe(1.5)
    expect(parseNumber('abc')).toBe(0)
  })
  it('etiqueta el día de hoy', () => {
    expect(dayLabel(Date.now())).toBe('Hoy')
  })
})
