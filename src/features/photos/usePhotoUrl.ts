import { useEffect, useState } from 'react'
import { useInventory } from '../inventory/InventoryProvider'

/** URL temporal de una foto guardada; se libera al dejar de usarla. */
export function usePhotoUrl(photoId: string | null): string | null {
  const { repo } = useInventory()
  const [state, setState] = useState<{ id: string; url: string } | null>(null)

  useEffect(() => {
    if (!photoId) return
    let url: string | undefined
    let cancelled = false
    void repo.getPhoto(photoId).then((blob) => {
      if (cancelled || !blob) return
      url = URL.createObjectURL(blob)
      setState({ id: photoId, url })
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [photoId, repo])

  return photoId && state?.id === photoId ? state.url : null
}
