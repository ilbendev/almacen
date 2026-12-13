import { STATUS_LABEL } from '../lib/stock'
import type { StockStatus } from '../lib/types'

const COLORS: Record<StockStatus, string> = {
  ok: 'bg-ok-soft text-ok',
  low: 'bg-low-soft text-low',
  out: 'bg-out-soft text-out',
}

/** El estado va siempre con texto, no solo con color. */
export function StatusPill({ status }: { status: StockStatus }) {
  return (
    <span
      className={`mt-0.5 inline-block rounded-full px-[7px] py-0.5 text-[11px] font-semibold ${COLORS[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
