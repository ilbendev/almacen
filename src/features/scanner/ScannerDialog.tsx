import { t } from '../../i18n'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../../components/Dialog'
import { decodeFrame, decodeImageFile } from './decode'

interface Props {
  open: boolean
  onCode: (code: string) => void
  onClose: () => void
}

type CameraState = 'starting' | 'live' | 'unavailable'

/** Lector en vivo con la cámara. Si no hay cámara o permiso, se lee de una foto o se escribe. */
export function ScannerDialog({ open, onCode, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState<CameraState>('starting')
  const [message, setMessage] = useState('')
  const [manual, setManual] = useState('')
  const handled = useRef(false)
  const onCodeRef = useRef(onCode)

  useEffect(() => {
    onCodeRef.current = onCode
  }, [onCode])

  useEffect(() => {
    if (!open) return
    handled.current = false
    let stream: MediaStream | undefined
    const run = { stopped: false }
    let timer: ReturnType<typeof setTimeout> | undefined

    const finish = (code: string) => {
      if (handled.current) return
      handled.current = true
      onCodeRef.current(code)
    }

    const loop = async () => {
      const el = video.current
      if (run.stopped || !el) return
      if (el.readyState >= 2 && el.videoWidth > 0) {
        const canvas = document.createElement('canvas')
        canvas.width = el.videoWidth
        canvas.height = el.videoHeight
        canvas.getContext('2d')?.drawImage(el, 0, 0)
        const code = await decodeFrame(canvas).catch(() => null)
        if (code) {
          finish(code)
          return
        }
      }
      timer = setTimeout(() => void loop(), 250)
    }

    void (async () => {
      try {
        if (!('mediaDevices' in navigator)) throw new Error('sin cámara')
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (run.stopped) {
          stream.getTracks().forEach((t) => {
            t.stop()
          })
          return
        }
        const el = video.current
        if (el) {
          el.srcObject = stream
          await el.play().catch(() => undefined)
        }
        setCamera('live')
        void loop()
      } catch {
        setCamera('unavailable')
        setMessage(t('scan.noCamera'))
      }
    })()

    return () => {
      run.stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => {
        t.stop()
      })
      setCamera('starting')
      setMessage('')
      setManual('')
    }
  }, [open])

  async function onFile(file: File | undefined) {
    if (!file) return
    setMessage(t('scan.reading'))
    const code = await decodeImageFile(file).catch(() => null)
    if (code) {
      handled.current = true
      onCode(code)
    } else {
      setMessage(t('scan.unreadable'))
    }
  }

  return (
    <Dialog open={open} onClose={onClose} label={t('inv.scanLabel')}>
      <h2 className="display m-0 mb-1.5 text-[22px]">{t('scan.title')}</h2>
      <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-xl bg-black">
        <video ref={video} muted playsInline className="size-full object-cover" />
        {camera === 'live' && (
          <div className="pointer-events-none absolute inset-x-[10%] top-1/2 h-0.5 bg-out/80" />
        )}
        {camera === 'starting' && (
          <p className="absolute inset-0 grid place-items-center text-sm text-white">
            {t('scan.opening')}
          </p>
        )}
      </div>
      <p className="m-0 mb-3 min-h-5 text-sm text-muted" role="status">
        {message || (camera === 'live' ? t('scan.aim') : '')}
      </p>
      <form
        className="mb-3 grid grid-cols-[1fr_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const code = manual.trim()
          if (code) {
            handled.current = true
            onCode(code)
          }
        }}
      >
        <label htmlFor="manual-code" className="sr-only">
          {t('scan.type')}
        </label>
        <input
          id="manual-code"
          className="field-input"
          inputMode="numeric"
          autoComplete="off"
          placeholder={t('scan.type')}
          value={manual}
          onChange={(e) => {
            setManual(e.target.value)
          }}
        />
        <button type="submit" className="btn btn-sec">
          {t('scan.search')}
        </button>
      </form>
      <div className="flex flex-col gap-2">
        <label className="btn btn-sec cursor-pointer">
          {t('scan.fromPhoto')}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              void onFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        <button type="button" className="btn btn-sec" onClick={onClose}>
          {t('common.cancel')}
        </button>
      </div>
    </Dialog>
  )
}
