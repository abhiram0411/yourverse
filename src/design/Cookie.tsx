import { useEffect, useId, useRef } from 'react'
import type { createCookie } from './CookieScene'

const finishes = {
  cookie: ['#ffdb91', '#ea973f', '#a84716'],
  silver: ['#ffffff', '#b6c4d4', '#53647c'],
  gold: ['#fff8bf', '#ffc42e', '#af5606'],
  diamond: ['#f1ffff', '#73e2fc', '#3271d2'],
}

type Props = {
  tier: keyof typeof finishes
  strength: number
  reduced: boolean
  reaction: number
}

// Shared chip layout for the lightweight portrait and the 3D model.
const chips = [
  [-0.62, 0.47, 0.115],
  [-0.19, 0.77, 0.145],
  [0.41, 0.67, 0.106],
  [0.78, 0.24, 0.125],
  [-0.84, -0.06, 0.082],
  [-0.6, -0.54, 0.127],
  [-0.08, -0.74, 0.092],
  [0.35, -0.67, 0.117],
  [0.72, -0.4, 0.08],
]

export default function Cookie({ tier, strength, reduced, reaction }: Props) {
  const id = useId()
  const host = useRef<HTMLSpanElement>(null)
  const model = useRef<ReturnType<typeof createCookie>>(undefined)
  const power = Math.min(1, Math.max(0, strength))
  const current = useRef({ power, reaction })
  const [light, mid, edge] = finishes[tier]

  useEffect(() => {
    current.current = { power, reaction }
    model.current?.update(power, reaction)
  }, [power, reaction])

  useEffect(() => {
    const root = host.current!
    const device = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (
      reduced ||
      device.connection?.saveData ||
      !window.IntersectionObserver ||
      !window.WebGL2RenderingContext
    )
      return
    const portrait = root.querySelector('svg')!
    const canvas = document.createElement('canvas')
    let visible = false
    let started = false
    let disposed = false
    function dispose() {
      disposed = true
      model.current?.dispose()
      model.current = undefined
      canvas.remove()
      portrait.style.display = 'block'
    }
    async function refresh() {
      const active = visible && !document.hidden
      if (disposed) return
      model.current?.play(active)
      if (!active || started) return
      started = true
      try {
        const gl = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        })
        if (!gl) return
        const { createCookie } = await import('./CookieScene')
        if (disposed || !visible || document.hidden) {
          started = false
          return
        }
        const { power, reaction } = current.current
        model.current = createCookie(gl, tier, finishes[tier], chips, power, reaction)
        portrait.style.display = 'none'
        root.append(canvas)
        model.current.play(true)
      } catch {
        // Keep the portrait if the optional chunk or GPU is unavailable.
        if (!disposed) dispose()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      void refresh()
    })
    observer.observe(root)
    canvas.addEventListener('webglcontextlost', dispose)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      visible = false
      observer.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      canvas.removeEventListener('webglcontextlost', dispose)
      dispose()
    }
  }, [tier, reduced])

  return (
    <span
      ref={host}
      aria-hidden="true"
      className="cookie-model"
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        background: 'radial-gradient(ellipse 36% 4.5% at 50% 91%, #27100532, transparent)',
      }}
    >
      <svg width="100%" height="100%" viewBox="-170 -150 340 340" fill="#431e16">
        <defs>
          <radialGradient id={id} cx=".36" cy=".32" r=".75">
            <stop stopColor={light} />
            <stop offset=".7" stopColor={mid} />
            <stop offset="1" stopColor={edge} />
          </radialGradient>
        </defs>
        {[-1, 1].map((s) => (
          <g key={s} transform={s < 0 ? 'scale(-1 1)' : undefined}>
            <path d="M38 74L43 134" stroke={edge} strokeWidth="24" strokeLinecap="round" />
            <ellipse cx="48" cy="137" rx="27" ry="17" />
            <path
              d={s > 0 || power > 0.5 ? 'M77 15Q134 62 135 -23' : 'M77 15Q114 15 132 56'}
              fill="none"
              stroke={edge}
              strokeWidth={19 + power * 22}
              strokeLinecap="round"
            />
            <circle
              cx="135"
              cy={s > 0 || power > 0.5 ? -25 : 56}
              r="21"
              fill="#fff5d8"
              stroke="#dba76d"
              strokeWidth="4"
            />
          </g>
        ))}
        <circle r="101" cy="4" fill={edge} />
        <circle r="100" fill={'url(#' + id + ')'} />
        {chips.map(([x, y, r]) => (
          <circle key={x} cx={100 * x} cy={-100 * y} r={100 * r} />
        ))}
        {[-1, 1].map((s) => (
          <g key={s} transform={'translate(' + 34 * s + ' 0)'}>
            <ellipse cy="-2" rx="13" ry="17" fill="#24130e" />
            <circle cx="-4" cy="-8" r="5" fill="white" />
            <ellipse cx={18 * s} cy="20" rx="13" ry="7" fill="#fa8170" />
            <path
              d="M-11 -28Q-2 -36 8 -30"
              fill="none"
              stroke="#472211"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path d="M-20 20Q0 25 20 20C16 51 -16 51 -20 20" />
        <ellipse cy="35" rx="10" ry="5" fill="#fa8170" />
      </svg>
    </span>
  )
}
