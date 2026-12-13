import { t } from '../i18n'
import { Dialog } from './Dialog'

interface Props {
  open: boolean
  title: string
  text: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ open, title, text, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <Dialog open={open} onClose={onCancel} label={title}>
      <h2 className="display m-0 mb-1.5 text-[22px]">{title}</h2>
      <p className="m-0 mb-3.5 text-muted [overflow-wrap:anywhere]">{text}</p>
      <div className="flex flex-col gap-2">
        <button type="button" className="btn bg-out text-white" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" className="btn btn-sec" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </Dialog>
  )
}
