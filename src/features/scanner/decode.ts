const FORMATS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'code_93',
  'itf',
  'codabar',
  'qr_code',
  'data_matrix',
]

let detectorPromise: Promise<BarcodeDetector | null> | undefined

/** Detector nativo (Android, Chrome de escritorio) si existe. */
function nativeDetector(): Promise<BarcodeDetector | null> {
  detectorPromise ??= (async () => {
    if (typeof window.BarcodeDetector === 'undefined') return null
    try {
      const supported = await window.BarcodeDetector.getSupportedFormats()
      return new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) })
    } catch {
      return null
    }
  })()
  return detectorPromise
}

/** ZXing pesa bastante: solo se descarga cuando el detector nativo no existe o falla. */
async function zxingReader() {
  const zxing = await import('@zxing/library')
  const hints = new Map<import('@zxing/library').DecodeHintType, unknown>()
  hints.set(zxing.DecodeHintType.TRY_HARDER, true)
  const reader = new zxing.MultiFormatReader()
  reader.setHints(hints)
  return { zxing, reader }
}

async function decodeCanvasZXing(canvas: HTMLCanvasElement): Promise<string | null> {
  const { zxing, reader } = await zxingReader()
  try {
    const bitmap = new zxing.BinaryBitmap(
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- API estable de ZXing 0.21
      new zxing.HybridBinarizer(new zxing.HTMLCanvasElementLuminanceSource(canvas)),
    )
    return reader.decode(bitmap).getText()
  } catch {
    return null
  }
}

/** Lee el código de un fotograma de vídeo (ya dibujado en un canvas). */
export async function decodeFrame(canvas: HTMLCanvasElement): Promise<string | null> {
  const native = await nativeDetector()
  if (native) {
    try {
      const found = await native.detect(canvas)
      const first = found[0]
      if (first) return first.rawValue
    } catch {
      // se prueba con ZXing
    }
  }
  return decodeCanvasZXing(canvas)
}

/** Lee el código de una foto, probando varios tamaños y también girada. */
export async function decodeImageFile(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file)
  try {
    const native = await nativeDetector()
    if (native) {
      try {
        const found = await native.detect(bitmap)
        const first = found[0]
        if (first) return first.rawValue
      } catch {
        // se prueba con ZXing
      }
    }
    for (const max of [1400, 900, 2000]) {
      for (const rotate of [false, true]) {
        const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
        const w = Math.round(bitmap.width * scale)
        const h = Math.round(bitmap.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = rotate ? h : w
        canvas.height = rotate ? w : h
        const ctx = canvas.getContext('2d')
        if (!ctx) continue
        if (rotate) {
          ctx.translate(h, 0)
          ctx.rotate(Math.PI / 2)
        }
        ctx.drawImage(bitmap, 0, 0, w, h)
        const code = await decodeCanvasZXing(canvas)
        if (code) return code
      }
    }
    return null
  } finally {
    bitmap.close()
  }
}
