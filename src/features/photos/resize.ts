export const MAX_PHOTO_SIDE = 1200

export function fitWithin(width: number, height: number, max = MAX_PHOTO_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Reduce una foto a 1200 px como máximo y la guarda como JPEG. */
export async function resizePhoto(file: Blob, max = MAX_PHOTO_SIDE, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, max)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Sin canvas')
    ctx.drawImage(bitmap, 0, 0, width, height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b)
          else reject(new Error('No se pudo comprimir la foto'))
        },
        'image/jpeg',
        quality,
      )
    })
  } finally {
    bitmap.close()
  }
}
