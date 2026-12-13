import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  label: string
  /** `sheet`: pantalla completa · `modal`: tarjeta abajo. */
  variant?: 'sheet' | 'modal'
  children: ReactNode
}

/** Diálogo nativo `<dialog>`: foco atrapado, Escape y fondo inerte los gestiona el navegador. */
export function Dialog({ open, onClose, label, variant = 'modal', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const cls =
    variant === 'sheet'
      ? 'm-0 h-full max-h-none w-full max-w-none bg-bg p-0 open:flex open:flex-col'
      : 'mx-auto mt-auto mb-0 w-full max-w-[440px] rounded-t-2xl bg-surface p-[18px] sm:mb-auto sm:rounded-2xl'

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={cls}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      {open ? children : null}
    </dialog>
  )
}
