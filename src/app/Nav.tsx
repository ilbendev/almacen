import { ArrowsIcon, BoxIcon, GearIcon, ListIcon, ScanIcon } from '../components/icons'

export type View = 'inv' | 'rep' | 'mov' | 'set'

interface Props {
  view: View
  restockCount: number
  onView: (view: View) => void
  onScan: () => void
}

const tab =
  'relative flex min-h-11 cursor-pointer flex-col items-center gap-0.5 border-0 bg-transparent py-1.5 text-[11.5px] font-medium text-muted aria-[current=page]:text-accent'

export function Nav({ view, restockCount, onView, onScan }: Props) {
  const item = (v: View, label: string, icon: React.ReactNode, badge = 0) => (
    <button
      type="button"
      className={tab}
      aria-current={view === v ? 'page' : undefined}
      onClick={() => {
        onView(v)
      }}
    >
      {icon}
      {label}
      {badge > 0 && (
        <span className="absolute top-0.5 right-[calc(50%-18px)] grid h-[17px] min-w-[17px] place-items-center rounded-full bg-out px-1 text-[10px] font-bold text-white">
          {badge}
          <span className="sr-only"> por reponer</span>
        </span>
      )}
    </button>
  )

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-[6] border-t border-line bg-surface px-2 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+6px)]"
    >
      <div className="mx-auto grid max-w-[640px] grid-cols-[1fr_1fr_84px_1fr_1fr] items-end">
        {item('inv', 'Inventario', <BoxIcon />)}
        {item('rep', 'Reponer', <ListIcon />, restockCount)}
        <div>
          <button
            type="button"
            aria-label="Escanear código de barras"
            onClick={onScan}
            className="mx-auto -mt-[26px] grid size-16 cursor-pointer place-items-center rounded-full border-0 bg-accent text-accent-ink shadow-[0_6px_16px_rgba(36,87,197,0.35)]"
          >
            <ScanIcon />
          </button>
          <span
            className="mt-0.5 block text-center text-[11.5px] font-semibold text-accent"
            aria-hidden="true"
          >
            Escanear
          </span>
        </div>
        {item('mov', 'Movimientos', <ArrowsIcon />)}
        {item('set', 'Ajustes', <GearIcon />)}
      </div>
    </nav>
  )
}
