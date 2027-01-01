import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from 'react'
import { ArrowDown } from 'lucide-react'
import { resetFollow, useCamera } from './journey'
import type { Gesture } from './OrbScene'

const OrbScene = lazy(() => import('./OrbScene'))
const LightGlobe = lazy(() => import('./LightGlobe'))

class SafeCanvas extends Component<{ children: ReactNode; lost: () => void }> {
  static getDerivedStateFromError() {
    return { failed: true }
  }
  state = { failed: false }
  componentDidCatch() {
    this.props.lost()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function supportsScene() {
  const device = navigator as Navigator & {
    connection?: { saveData?: boolean }
  }
  if (device.connection?.saveData) return false
  try {
    const context = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!context
  } catch {
    return false
  }
}

// Each letter keeps its original hit area while it lifts.
const words = [
  { word: 'Your', edges: [-16, 75, 170, 274, 360] },
  { word: 'Verse', edges: [0, 85, 158, 223, 288, 360] },
]

export function Orb({ reduced, quiet }: { reduced: boolean; quiet: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const globe = useRef<HTMLDivElement>(null)
  const releaseTimer = useRef<number | undefined>(undefined)
  const gesture = useRef<Gesture>({ x: 0, y: 0, hover: false, pulse: 0 })
  const [renderer, setRenderer] = useState<'webgl' | 'light' | 'poster'>()
  const [compact] = useState(() => matchMedia('(max-width: 760px)').matches)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const onLost = useCallback(() => {
    setReady(false)
    setRenderer((current) => (current === 'webgl' ? 'light' : 'poster'))
  }, [])
  const start = useCallback(() => {
    setRenderer(!quiet && !compact && supportsScene() ? 'webgl' : 'light')
  }, [quiet, compact])
  useEffect(() => {
    if (!active || reduced || renderer) return
    // Paint the small poster first. A pointer can still start the scene immediately.
    const timer = window.setTimeout(start, compact ? 900 : 250)
    return () => window.clearTimeout(timer)
  }, [active, reduced, renderer, start, compact])
  useEffect(() => {
    const stage = ref.current
    return () => {
      window.clearTimeout(releaseTimer.current)
      resetFollow(stage)
    }
  }, [reduced])
  useEffect(() => {
    const stage = ref.current
    if (reduced || !stage) return
    let visible = true
    const check = () => {
      const show = visible && !document.hidden
      setActive(show)
      if (!show) {
        gesture.current.hover = false
        gesture.current.held = false
        gesture.current.pulse = 0
        setReady(false)
      }
    }
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            check()
          })
        : null
    observer?.observe(stage)
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', check)
    }
  }, [reduced])
  useCamera(ref, gesture, reduced)

  const Scene =
    active && !reduced && (renderer === 'webgl' ? OrbScene : renderer === 'light' ? LightGlobe : null)
  const settle = () => resetFollow(ref.current)
  function follow(e: PointerEvent<HTMLDivElement>) {
    if (quiet || !e.isPrimary || window.scrollY > 12) return
    const stage = e.currentTarget
    const rect = stage.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    const range = Math.min(28, rect.width * 0.046)
    stage.style.setProperty('--follow-x', x * range + 'px')
    stage.style.setProperty('--follow-y', (y - 0.35) * range + 'px')
    window.clearTimeout(releaseTimer.current)
    if (e.pointerType !== 'mouse') releaseTimer.current = window.setTimeout(settle, 520)
  }
  function point(e: PointerEvent<HTMLDivElement>) {
    if (quiet || !globe.current || !e.isPrimary || window.scrollY > 12) return
    if (!renderer) start()
    const rect = globe.current.getBoundingClientRect()
    const g = gesture.current
    g.aimed = true
    g.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    g.y = 1 - ((e.clientY - rect.top) / rect.height) * 2
    g.hover = e.pointerType === 'mouse'
    g.held = g.hover && e.buttons === 1
    g.pulse = g.hover ? 0 : 0.85
    g.redraw?.()
  }
  function release() {
    if (!gesture.current.hover && !gesture.current.pulse) return
    gesture.current.hover = false
    gesture.current.held = false
    gesture.current.pulse = 0
    gesture.current.redraw?.()
  }
  function lift(e: PointerEvent<SVGGElement>) {
    if (quiet || !e.isPrimary || window.scrollY > 12) return
    if (e.pointerType !== 'touch') {
      e.currentTarget.dataset.raised = ''
      return
    }
    // Taps have no sustained hover, so keep their short bounce.
    const letter = e.currentTarget.querySelector('text')
    if (!letter || letter.getAnimations().length) return
    letter.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.05, .91)', offset: 0.12 },
        { transform: 'translateY(-24%) scale(.96, 1.05)', offset: 0.4 },
        { transform: 'scale(1.04, .94)', offset: 0.68 },
        { transform: 'translateY(-5%)', offset: 0.83 },
        { transform: 'none' },
      ],
      { duration: 560, easing: 'ease-in-out' },
    )
  }
  return (
    <div
      className="orb-stage"
      data-active={active}
      ref={ref}
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerCancel={settle}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') settle()
      }}
    >
      <h1 aria-label="YourVerse">
        {words.map(({ word, edges }) => (
          <span key={word} aria-hidden="true">
            <svg viewBox="0 0 360 190" preserveAspectRatio="none" focusable="false">
              {[...word].map((letter, i) => {
                const width = edges[i + 1] - edges[i]
                return (
                  <g
                    key={i}
                    onPointerEnter={lift}
                    onPointerLeave={(e) => e.currentTarget.removeAttribute('data-raised')}
                  >
                    <rect x={edges[i]} width={width} height="190" fill="transparent" />
                    <text
                      x={edges[i]}
                      y="179"
                      textLength={i === 0 ? width * 1.15 : width}
                      lengthAdjust="spacingAndGlyphs"
                    >
                      {letter}
                    </text>
                  </g>
                )
              })}
            </svg>
          </span>
        ))}
      </h1>
      <div
        className="orb-art"
        aria-hidden="true"
        data-ready={!!Scene && ready}
        onPointerMove={point}
        onPointerDown={point}
        onPointerUp={() => {
          gesture.current.held = false
        }}
        onPointerCancel={release}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') release()
        }}
      >
        <div className="orb-float" ref={globe}>
          <img
            width="1100"
            height="1100"
            fetchPriority="high"
            src="/design/living-orb.webp"
            srcSet={
              compact
                ? '/design/living-orb-640.webp'
                : '/design/living-orb-640.webp 640w, /design/living-orb.webp 1100w'
            }
            sizes="(max-width: 760px) min(87vw, 45svh), min(47vw, 75svh, 800px)"
            alt="Blue dotted globe representing YourVerse"
          />
          {Scene && (
            <SafeCanvas key={renderer} lost={onLost}>
              <Suspense fallback={null}>
                <Scene gesture={gesture} onReady={onReady} onLost={onLost} />
              </Suspense>
            </SafeCanvas>
          )}
        </div>
      </div>
      <a className="demo-link" href="#connections">
        <ArrowDown size={20} />
        <span>Try a capture</span>
      </a>
    </div>
  )
}
