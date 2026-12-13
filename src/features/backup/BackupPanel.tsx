import { useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import type { Snapshot } from '../../lib/types'
import { useInventory } from '../inventory/InventoryProvider'
import { BackupError, parseBackup, serializeBackup } from './backup'

export function BackupPanel() {
  const { repo, restore } = useInventory()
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
      toast('Copia guardada')
    } catch {
      toast('No se pudo crear la copia.')
    }
  }

  async function pick(f: File | undefined) {
    if (!f) return
    try {
      setIncoming(parseBackup(await f.text()))
    } catch (err) {
      toast(err instanceof BackupError ? err.message : 'No se pudo leer el archivo.', 4000)
    }
  }

  return (
    <section aria-labelledby="backup-title">
      <h2 id="backup-title" className="display mt-6 mb-2 text-lg tracking-wide text-muted">
        Copia de seguridad
      </h2>
      <p className="hint mt-0 mb-2">
        Guarda productos, movimientos y fotos en un archivo. Al importar se sustituye todo lo que
        hay ahora.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-sec" onClick={() => void download()}>
          Exportar copia
        </button>
        <button
          type="button"
          className="btn btn-sec"
          onClick={() => {
            file.current?.click()
          }}
        >
          Importar copia
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Archivo de copia de seguridad"
        tabIndex={-1}
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <ConfirmDialog
        open={incoming !== null}
        title="Importar copia"
        text={`Se sustituirá el inventario actual por la copia (${incoming?.products.length ?? 0} productos). No se puede deshacer.`}
        confirmLabel="Importar"
        onCancel={() => {
          setIncoming(null)
        }}
        onConfirm={() => {
          const snapshot = incoming
          setIncoming(null)
          if (snapshot) {
            void restore(snapshot).then(
              () => {
                toast('Copia importada')
              },
              () => {
                toast('No se pudo importar la copia.')
              },
            )
          }
        }}
      />
    </section>
  )
}
