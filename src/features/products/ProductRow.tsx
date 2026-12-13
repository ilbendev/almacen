import { unitLabel } from '../../i18n'
import { StatusPill } from '../../components/StatusPill'
import { formatQty } from '../../lib/format'
import { stockStatus } from '../../lib/stock'
import type { Product } from '../../lib/types'
import { ProductPhoto } from '../photos/ProductPhoto'

const BAR = { ok: 'before:bg-ok', low: 'before:bg-low', out: 'before:bg-out' }

interface Props {
  product: Product
  quantity: number
  subtitle: string
  onOpen: () => void
}

export function ProductRow({ product, quantity, subtitle, onOpen }: Props) {
  const status = stockStatus(quantity, product.minStock)
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`relative grid w-full cursor-pointer grid-cols-[52px_1fr_auto] items-center gap-3 overflow-hidden rounded-xl border border-line bg-surface py-2 pr-2.5 pl-2 text-start before:absolute before:inset-y-0 before:start-0 before:w-1 before:content-[''] ${BAR[status]}`}
    >
      <ProductPhoto product={product} />
      <div className="min-w-0">
        <div className="leading-tight font-semibold [overflow-wrap:anywhere]">{product.name}</div>
        <div className="mt-0.5 text-[12.5px] text-muted [overflow-wrap:anywhere]">
          {subtitle || ' '}
        </div>
      </div>
      <div className="text-end">
        <b className="display block text-[26px] leading-none tabular-nums">{formatQty(quantity)}</b>
        <span className="text-[11.5px] text-muted">{unitLabel(product.unit)}</span>
        <br />
        <StatusPill status={status} />
      </div>
    </button>
  )
}
