import { t } from '../../i18n'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import type { Snapshot } from '../../lib/types'
import { useInventory } from '../inventory/InventoryProvider'
import { BackupError, parseBackup, serializeBackup } from './backup'

export function BackupPanel() {
  const { repo, restore, products } = useInventory()
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [incoming, setIncoming] = useState<Snapshot | null>(null)

  async function download() {
    try {
      const json = await serializeBackup(await repo.exportAll())
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `almacen-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast(t('backup.saved'))
    } catch {
      toast(t('backup.saveFailed'))
    }
  }

  async function pick(f: File | undefined) {
    if (!f) return
    try {
      setIncoming(parseBackup(await f.text()))
    } catch (err) {
      toast(err instanceof BackupError ? err.message : t('backup.readFailed'), 4000)
    }
  }

  return (
    <section aria-labelledby="backup-title">
      <h2 id="backup-title" className="m-0 mt-7 mb-2 text-lg font-semibold text-ink">
        {t('backup.title')}
      </h2>
      <h3 className="m-0 mb-1 text-base font-semibold">{t('backup.saveTitle')}</h3>
      <p className="hint mt-0 mb-3">{t('backup.saveText', { n: products.length })}</p>
      <button type="button" className="btn" onClick={() => void download()}>
        {t('backup.saveTitle')}
      </button>
      <h3 className="m-0 mt-5 mb-1 text-base font-semibold">{t('backup.restoreTitle')}</h3>
      <p className="hint mt-0 mb-3">{t('backup.restoreText')}</p>
      <button
        type="button"
        className="btn btn-sec"
        onClick={() => {
          file.current?.click()
        }}
      >
        {t('backup.choose')}
      </button>
      <p className="hint mt-5">{t('backup.note')}</p>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label={t('backup.file')}
        tabIndex={-1}
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <ConfirmDialog
        open={incoming !== null}
        title={t('backup.restoreTitle')}
        text={t('backup.confirmText', { n: incoming?.products.length ?? 0 })}
        confirmLabel={t('backup.restore')}
        onCancel={() => {
          setIncoming(null)
        }}
        onConfirm={() => {
          const snapshot = incoming
          setIncoming(null)
          if (snapshot) {
            void restore(snapshot).then(
              () => {
                toast(t('backup.restored'))
              },
              () => {
                toast(t('backup.restoreFailed'))
              },
            )
          }
        }}
      />
    </section>
  )
}
