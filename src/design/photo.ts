import { image } from '../api'
import type { Entry } from '../model'

// Preserve private storage hashes. Convert only the wardrobe display copy.
export function photoQuery(item: Entry) {
  const garment = Boolean(item.garment)
  return {
    queryKey: ['photo', item.photo, garment ? 'png' : 'original'],
    enabled: !!item.photo,
    staleTime: Infinity,
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      const source = await image(item.photo!, signal)
      if (!garment) return source
      const photo = new Image()
      photo.src = source
      await photo.decode()
      signal.throwIfAborted()
      const canvas = document.createElement('canvas')
      canvas.width = photo.naturalWidth
      canvas.height = photo.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Photo unavailable')
      context.drawImage(photo, 0, 0)
      return canvas.toDataURL('image/png')
    },
  }
}
