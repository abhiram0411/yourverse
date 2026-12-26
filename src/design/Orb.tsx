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
  if (device.connection?.saveData || !('IntersectionObserver' in window)) return false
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

// Fixed hit areas keep the pointer over the letter even at the top of its jump.
const words = [
  { word: 'Your', edges: [-16, 75, 170, 274, 360] },
  { word: 'Verse', edges: [0, 85, 158, 223, 288, 360] },
]

export function Orb({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const globe = useRef<HTMLDivElement>(null)
  const releaseTimer = useRef<number | undefined>(undefined)
  const gesture = useRef<Gesture>({ x: 0, y: 0, hover: false, pulse: 0 })
  const [lost, setLost] = useState(false)
  const [requested, requestScene] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const onLost = useCallback(() => setLost(true), [])
  const start = useCallback(() => {
    if (supportsScene()) requestScene(true)
    else setLost(true)
  }, [])
  useEffect(() => {
    if (!active || reduced || requested || lost) return
    // Paint the small poster first. A pointer can still start the scene immediately.
    const timer = window.setTimeout(start, 700)
    return () => window.clearTimeout(timer)
  }, [active, reduced, requested, lost, start])
  useEffect(() => {
    const stage = ref.current
    return () => {
      window.clearTimeout(releaseTimer.current)
      resetFollow(stage)
    }
  }, [reduced])
  useEffect(() => {
    const stage = ref.current
    if (reduced || !stage || !('IntersectionObserver' in window)) return
    let visible = true
    const check = () => {
      const show = visible && !document.hidden
      setActive(show)
      if (!show) {
        gesture.current.hover = false
        gesture.current.pulse = 0
        setReady(false)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      check()
    })
    observer.observe(stage)
    document.addEventListener('visibilitychange', check)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', check)
    }
  }, [reduced])
  useCamera(ref, gesture, reduced)

  const enabled = active && requested && !reduced && !lost
  const settle = () => resetFollow(ref.current)
  function follow(e: PointerEvent<HTMLDivElement>) {
    if (reduced || !e.isPrimary || window.scrollY > 12) return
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
    if (reduced || lost || !globe.current || !e.isPrimary || window.scrollY > 12) return
    if (!requested) start()
    const rect = globe.current.getBoundingClientRect()
    const g = gesture.current
    g.aimed = true
    g.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    g.y = 1 - ((e.clientY - rect.top) / rect.height) * 2
    g.hover = e.pointerType === 'mouse'
    g.pulse = g.hover ? 2.5 : 0.85
    g.redraw?.()
  }
  function release() {
    if (!gesture.current.hover && !gesture.current.pulse) return
    gesture.current.hover = false
    gesture.current.pulse = 0
    gesture.current.redraw?.()
  }
  function jump(e: PointerEvent<SVGGElement>) {
    if (reduced || !e.isPrimary || window.scrollY > 12) return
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
                  <g key={i} onPointerEnter={jump}>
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
        data-ready={enabled && ready}
        onPointerMove={point}
        onPointerDown={point}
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
            srcSet="/design/living-orb-640.webp 640w, /design/living-orb.webp 1100w"
            sizes="(max-width: 760px) min(87vw, 45svh), min(47vw, 75svh, 800px)"
            alt=""
          />
          {enabled && (
            <SafeCanvas lost={onLost}>
              <Suspense fallback={null}>
                <OrbScene gesture={gesture} onReady={onReady} onLost={onLost} />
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
