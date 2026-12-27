import { useEffect, useRef } from 'react'
import { particles, latitudeBands, initialLongitude, advance } from './particles'
import { createRaster } from './globeRaster'
import type { Props } from './OrbScene'

// Same tilted sphere without a WebGL context or the Three.js download.
export default function LightGlobe({ gesture, onReady, onLost }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return onLost()
    const input = gesture.current
    const bands = Math.min(128, latitudeBands(canvas.clientWidth))
    const half = Math.max(1, Math.min(480, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2) / 2)))
    canvas.width = canvas.height = 2 * half
    // Keep one frame in flight. Transfer its pixels back and forth without copying.
    let image = ctx.createImageData(canvas.width, canvas.height)
    let worker: Worker | undefined
    let local: ReturnType<typeof createRaster> | undefined
    let pick: ReturnType<typeof particles>['pick'] | undefined
    let pending = false
    let ready = false
    const present = (result: ImageData) => {
      image = result
      pending = false
      ctx.putImageData(image, 0, 0)
      if (!ready) onReady()
      ready = true
      schedule()
    }
    if (typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined') {
      try {
        worker = new Worker(new URL('./globe.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = (event: MessageEvent<ImageData>) => present(event.data)
        worker.onerror = (event) => {
          event.preventDefault()
          worker?.terminate()
          worker = undefined
          pending = false
          image = ctx.createImageData(canvas.width, canvas.height)
          schedule()
        }
      } catch {
        // A browser can support workers but disallow starting one for this page.
      }
    }
    let frame = 0
    let last = 0
    function schedule() {
      if (!pending && !frame) frame = requestAnimationFrame(draw)
    }
    const draw = (now: number) => {
      frame = 0
      if (input.zooming && last) return
      if (last && now - last < 40) return schedule()
      const angle = advance(input, last ? (now - last) / 1000 : 0)
      last = now
      const { x, y, hover, pulse } = input
      const point = { x, y, hover, pulse, angle }
      if (worker) {
        pending = true
        worker.postMessage({ bands, input: point, frame: image }, [image.data.buffer])
      } else {
        local ??= createRaster(ctx, bands, canvas.width)
        local.paint(point, image)
        present(image)
      }
    }
    input.pick = (x, y) => {
      pick ??= local?.pick ?? particles(bands).pick
      return pick(input.longitude ?? initialLongitude, x, y)
    }
    input.redraw = schedule
    schedule()
    return () => {
      worker?.terminate()
      cancelAnimationFrame(frame)
      input.redraw = input.pick = undefined
    }
  }, [gesture, onReady, onLost])
  return (
    <div>
      <canvas ref={ref} style={{ width: '100%', height: '100%' }} />
    </div>
  )
}
