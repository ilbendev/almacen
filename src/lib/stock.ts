import { intlLocale, t, unitLabel } from '../i18n'
import { formatQty, normalize } from './format'
import type { Product, StockStatus } from './types'

export const UNITS = [
  'unidades',
  'cajas',
  'paquetes',
  'botellas',
  'latas',
  'kg',
  'litros',
  'metros',
]

export function stockStatus(quantity: number, minStock: number): StockStatus {
  if (quantity <= 0) return 'out'
  if (minStock > 0 && quantity <= minStock) return 'low'
  return 'ok'
}

/** Cantidad sugerida para llegar al doble del mínimo. */
export function suggestedOrder(quantity: number, minStock: number): number {
  return Math.max(0, minStock * 2 - quantity)
}

export function matchesQuery(product: Product, categoryName: string, query: string): boolean {
  const q = normalize(query)
  if (!q) return true
  return [product.name, product.barcode, product.location, categoryName, product.notes].some((v) =>
    normalize(v).includes(q),
  )
}

export interface RestockLine {
  product: Product
  quantity: number
  status: StockStatus
  suggested: number
}

export function restockList(
  products: Product[],
  quantityOf: (p: Product) => number,
): RestockLine[] {
  return products
    .map((product) => {
      const quantity = quantityOf(product)
      return {
        product,
        quantity,
        status: stockStatus(quantity, product.minStock),
        suggested: suggestedOrder(quantity, product.minStock),
      }
    })
    .filter((l) => l.status !== 'ok')
    .sort(
      (a, b) =>
        Number(b.status === 'out') - Number(a.status === 'out') ||
        a.product.name.localeCompare(b.product.name, intlLocale()),
    )
}

export function restockText(lines: RestockLine[]): string {
  const rows = lines.map((l) => {
    const order = l.suggested ? ` (${t('restock.order', { qty: formatQty(l.suggested) })})` : ''
    const line = t('restock.listLine', {
      name: l.product.name,
      qty: formatQty(l.quantity),
      unit: unitLabel(l.product.unit),
    })
    return line + order
  })
  return [t('restock.listTitle'), ...rows].join('\n')
}
