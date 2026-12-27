import { useEffect, useRef } from 'react'
import { particles, latitudeBands, initialLongitude, radius, advance } from './particles'
import type { Props } from './OrbScene'

// Same tilted sphere without a WebGL context or the Three.js download.
export default function LightGlobe({ gesture, onReady, onLost }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return onLost()
    const input = gesture.current
    const { project, pick, pitch } = particles(Math.min(160, latitudeBands(canvas.clientWidth)))
    const half = Math.round((canvas.clientWidth * Math.min(devicePixelRatio, 2)) / 2)
    canvas.width = canvas.height = 2 * half
    ctx.setTransform(half, 0, 0, -half, half, half)
    const colors = ctx.createLinearGradient(-0.72, 0.45, 0.5, -0.3)
    colors.addColorStop(0, '#f3ffff')
    colors.addColorStop(0.55, '#92d8ff')
    colors.addColorStop(1, '#468bd1')
    const water = ctx.createLinearGradient(-0.72, 0.45, 0.5, -0.3)
    water.addColorStop(0, '#75d9ffcf')
    water.addColorStop(1, '#2045808c')
    let frame = 0
    let last = 0
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const draw = (now: number) => {
      frame = 0
      if (input.zooming && last) return
      if (last && now - last < 40) return schedule()
      const angle = advance(input, last ? (now - last) / 1000 : 0)
      ctx.clearRect(-1, -1, 2, 2)
      project(angle, (x, y, z, landDot, grain) => {
        ctx.fillStyle = grain > 0.95 ? '#c4e9ffae' : landDot ? colors : water
        let r = pitch * (landDot ? 0.22 : 0.16) * (0.55 + 0.9 * grain) * Math.min(1, 0.75 + z / radius)
        if (input.hover || input.pulse) {
          r *= 1 + Math.max(0, 1 - 16 * ((x - input.x) ** 2 + (y - input.y) ** 2)) * 0.4
        }
        // Individual flecks avoid tessellating a single path of overlapping circles.
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
      })
      if (!last) onReady()
      last = now
      schedule()
    }
    input.pick = (x, y) => pick(input.longitude ?? initialLongitude, x, y)
    input.redraw = schedule
    schedule()
    return () => {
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
