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
    const colors = ctx.createLinearGradient(-0.5, 0.7, 0.6, -0.7)
    colors.addColorStop(0, '#f5ffff')
    colors.addColorStop(1, '#62beff')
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
      const sea = new Path2D()
      const coast = new Path2D()
      project(angle, (x, y, z, landDot) => {
        const path = landDot ? coast : sea
        let r = pitch * (landDot ? 0.215 : 0.1) * Math.sqrt(z / radius)
        if (input.hover || input.pulse) {
          r *= 1 + Math.max(0, 1 - 16 * ((x - input.x) ** 2 + (y - input.y) ** 2)) * 0.4
        }
        path.moveTo(x + r, y)
        path.arc(x, y, r, 0, 2 * Math.PI)
      })
      ctx.clearRect(-1, -1, 2, 2)
      ctx.fillStyle = '#65a5df9c'
      ctx.fill(sea)
      ctx.fillStyle = colors
      ctx.fill(coast)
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
