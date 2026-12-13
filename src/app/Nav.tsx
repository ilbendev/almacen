import { t } from '../i18n'
import { ArrowsIcon, BoxIcon, ListIcon } from '../components/icons'

export type View = 'inv' | 'rep' | 'mov'

interface Props {
  view: View
  restockCount: number
  onView: (view: View) => void
}

const tab =
  'relative flex min-h-12 cursor-pointer flex-col items-center gap-0.5 border-0 bg-transparent py-1.5 text-[12px] font-medium text-muted aria-[current=page]:text-accent'

export function Nav({ view, restockCount, onView }: Props) {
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
        <span className="absolute top-0.5 end-[calc(50%-22px)] grid h-[17px] min-w-[17px] place-items-center rounded-full bg-out px-1 text-[10px] font-bold text-white">
          {badge}
          <span className="sr-only"> {t('nav.restockBadge')}</span>
        </span>
      )}
    </button>
  )

  return (
    <nav
      aria-label={t('nav.sections')}
      className="fixed inset-x-0 bottom-0 z-[6] border-t border-line bg-surface px-2 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+6px)]"
    >
      <div className="mx-auto grid max-w-[640px] grid-cols-3">
        {item('inv', t('nav.inventory'), <BoxIcon />)}
        {item('rep', t('nav.restock'), <ListIcon />, restockCount)}
        {item('mov', t('nav.movements'), <ArrowsIcon />)}
      </div>
    </nav>
  )
}
