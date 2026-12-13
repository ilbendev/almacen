import { t } from '../i18n'
import type { ReactNode } from 'react'
import { Dialog } from './Dialog'
import { BackIcon } from './icons'

interface Props {
  open: boolean
  title: string
  onBack: () => void
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function Sheet({ open, title, onBack, action, footer, children }: Props) {
  return (
    <Dialog open={open} onClose={onBack} label={title} variant="sheet">
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="grid size-11 cursor-pointer place-items-center rounded-[10px] text-ink rtl:rotate-180"
        >
          <BackIcon />
        </button>
        <h2 className="display m-0 flex-1 text-[22px] leading-[1.1] [overflow-wrap:anywhere]">
          {title}
        </h2>
        {action}
      </div>
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <div className="mx-auto max-w-[608px]">{children}</div>
      </div>
      {footer && (
        <div className="border-t border-line bg-surface px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)]">
          <div className="mx-auto grid max-w-[608px] grid-cols-[1fr_auto] gap-2">{footer}</div>
        </div>
      )}
    </Dialog>
  )
}
