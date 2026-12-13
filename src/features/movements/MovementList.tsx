import { dayLabel, formatQty, timeLabel } from '../../lib/format'
import type { Movement } from '../../lib/types'

const LABEL: Record<Movement['type'], string> = {
  entrada: 'Entrada',
  salida: 'Salida',
  ajuste: 'Ajuste',
  alta: 'Alta',
}
const SIGN: Record<Movement['type'], string> = { entrada: '+', alta: '+', salida: '−', ajuste: '=' }
const ICON: Record<Movement['type'], string> = {
  entrada: 'bg-ok-soft text-ok',
  alta: 'bg-ok-soft text-ok',
  salida: 'bg-out-soft text-out',
  ajuste: 'bg-accent-soft text-accent',
}

export function MovementRow({ movement: m, showName }: { movement: Movement; showName: boolean }) {
  return (
    <li className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 border-b border-line py-2.5 last:border-b-0">
      <span
        className={`grid size-[30px] place-items-center rounded-lg font-bold ${ICON[m.type]}`}
        aria-hidden="true"
      >
        {SIGN[m.type]}
      </span>
      <div className="min-w-0">
        <b className="font-semibold [overflow-wrap:anywhere]">
          {showName ? m.productName : LABEL[m.type]}
        </b>
        <span className="block text-[12.5px] text-muted">
          {showName ? `${LABEL[m.type]} · ` : ''}
          {timeLabel(m.at)}
          {m.note ? ` · ${m.note}` : ''}
        </span>
      </div>
      <div className="display text-right text-xl tabular-nums">
        {m.type === 'ajuste'
          ? formatQty(m.resultingQuantity)
          : `${SIGN[m.type]}${formatQty(m.amount)}`}
        <span className="block font-sans text-[11.5px] font-normal text-muted">
          quedan {formatQty(m.resultingQuantity)}
        </span>
      </div>
    </li>
  )
}

/** Movimientos agrupados por día; esperan la lista ya ordenada de más reciente a más antigua. */
export function MovementList({
  movements,
  showName,
}: {
  movements: Movement[]
  showName: boolean
}) {
  const groups: { label: string; items: Movement[] }[] = []
  for (const m of movements) {
    const label = dayLabel(m.at)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.items.push(m)
    else groups.push({ label, items: [m] })
  }
  return (
    <>
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className="mt-4 mb-1.5 text-[12.5px] font-semibold text-muted capitalize">
            {g.label}
          </h3>
          <ul className="m-0 list-none rounded-xl border border-line bg-surface px-3 py-1">
            {g.items.map((m) => (
              <MovementRow key={m.id} movement={m} showName={showName} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
