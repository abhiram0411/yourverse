import { useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import type { Appearance } from '../contract'
import './theme.css'

type Cancel = () => void
const root = document.documentElement
let running: Cancel | undefined

// Cubic ridges trail each advancing drop. A second, narrower ridge splits off
// from the first before the wave catches both of them.
function inkPath(cx: number, cy: number, reach: number, t: number, leads: number[]) {
  const droplets: string[] = []
  let veins = ''
  let glints = ''
  const base = reach * t ** 1.37
  const flow = reach * Math.sin(Math.PI * t) * Math.min(1, t * 5) * 0.27
  const xy = (angle: number, r: number) =>
    (cx + r * Math.cos(angle)).toFixed(1) + ' ' + (cy + r * Math.sin(angle)).toFixed(1)
  const start = (i: number) => (2 * Math.PI * i) / 18 + 0.064 * Math.sin(8 * t + (i % 18) * 2)
  let path = 'M' + xy(start(0), base)
  for (let i = 0; i < 18; i++) {
    const a = start(i),
      b = start(i + 1),
      mid = (a + b) / 2
    const size = flow * (0.41 + leads[i] + 0.19 * Math.sin(i * 13.4 + 5 * t))
    const bend = 0.1 * Math.sin(i * 2.6 + 6 * t)
    const tip = mid + bend
    // Taper two curling strands from the crest. They share their root but
    // lead at different speeds. The glints only follow the thickest part.
    if (leads[i] > 0.12 || i % 3 === 1) {
      const phase = i * 4.2 + 12 * t
      const length = flow * (0.19 + leads[i] * 0.47 + 0.13 * Math.sin(phase))
      const startRadius = base + size * 0.96
      const curl = 0.065 * Math.sin(phase + 1)
      const width = Math.min(0.018, (0.086 * flow) / reach, 7 / (startRadius + 1))
      for (const side of [1, -1]) {
        const r = length * (side === 1 ? 1 : 0.56)
        const stem = (offset: number, progress: number) =>
          xy(tip + offset * side, startRadius + progress * r)
        const top = stem(0.055 + curl, 1)
        const basePoint = stem(-width, 0)
        const bendPoint = stem(0.108 - curl * 0.35, 0.66)
        const edge = 'M' + basePoint + ' C' + stem(-curl - width, 0.48) + ' ' + bendPoint
        veins +=
          edge +
          ' ' +
          top +
          ' C' +
          stem(0.124 - curl * 0.35, 0.68) +
          ' ' +
          stem(-curl + width, 0.53) +
          ' ' +
          stem(width, 0) +
          ' Z'
        glints += edge + ' ' + top
      }
    }
    if (i % 2 === 0) {
      const distance = base + size * (1.075 + 0.31 * Math.max(0, Math.sin(12 * t + i * 2)))
      droplets.push(xy(tip, distance))
    }
    path +=
      ' C' +
      xy(a + 0.1, base) +
      ' ' +
      xy(mid - 0.085 - bend, base + size * 0.88) +
      ' ' +
      xy(tip - 0.016, base + size)
    path += ' Q' + xy(tip, base + size * 1.13) + ' ' + xy(tip + 0.022, base + size)
    path +=
      ' C' +
      xy(mid + 0.05 - bend, base + size * 0.81) +
      ' ' +
      xy(mid - 0.07, base + size * 0.32) +
      ' ' +
      xy(mid + 0.035, base + size * 0.55)
    path +=
      ' Q' +
      xy(mid + 0.17, base + size * (0.71 + 0.15 * Math.sin(i + t * 8))) +
      ' ' +
      xy(mid + 0.075, base + size * 0.46)
    path += ' Q' + xy(mid + 0.024, base) + ' ' + xy(b, base)
  }
  return { path: path + ' Z', droplets, veins, glints }
}

// Keep the liquid rim in its own live transition layer. The clipped root
// snapshot underneath is the real interface, including the current scroll.
function createRim(cx: number, cy: number, returning: boolean) {
  // Read the gap beside the hero or workspace once. Nearby strands run ahead
  // while their neighbours stay short until the main front catches up.
  const column = document.querySelector('.orb-art, .sidebar')?.getBoundingClientRect()
  const seam = column?.width ? column.right : innerWidth * 0.5
  const angles = [
    Math.atan2(innerHeight * 0.24 - cy, -cx),
    Math.atan2(innerHeight * 0.7 - cy, seam - cx),
    Math.atan2(innerHeight - cy, innerWidth * 0.92 - cx),
    Math.atan2(innerHeight * 0.88 - cy, innerWidth * 0.19 - cx),
  ]
  const leads = Array.from({ length: 18 }, (_, i) =>
    Math.max(...angles.map((a) => Math.max(0, Math.cos(((i + 0.5) * Math.PI) / 9 - a)) ** 52)),
  )
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('ink-rim')
  const add = (tag: 'path' | 'circle', attrs: Record<string, string>) => {
    const node = document.createElementNS(svg.namespaceURI, tag)
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
    svg.append(node)
    return node
  }
  const veins = add('path', {
    fill: '#061127',
    stroke: '#061127',
    'stroke-width': '1.5',
    'stroke-linejoin': 'round',
  })
  const glints = add('path', {
    fill: 'none',
    stroke: returning ? '#e1f7ff' : '#80ceff',
    'stroke-width': '0.8',
  })
  const outline = add('path', {
    fill: 'none',
    stroke: '#061127',
    'stroke-width': '7',
    'stroke-linejoin': 'round',
  })
  const bevel = add('path', {
    fill: 'none',
    stroke: returning ? '#51bbff' : '#134fc3',
    'stroke-width': '2',
    transform: 'translate(-0.6,-1)',
    'stroke-linejoin': 'round',
  })
  const shine = add('path', {
    fill: 'none',
    stroke: returning ? '#ffffff' : '#b4deff',
    'stroke-width': '0.9',
    transform: 'translate(-0.6,-2)',
    'stroke-linejoin': 'round',
  })
  const drops = Array.from({ length: 9 }, () => [
    add('circle', { fill: '#061127', stroke: '#62baff' }),
    add('circle', { fill: '#f5f9ff' }),
  ])
  document.body.append(svg)
  return {
    svg,
    draw(x: number, y: number, reach: number, t: number) {
      const frame = inkPath(x, y, reach, t, leads)
      const { path, droplets } = frame
      veins.setAttribute('d', frame.veins)
      glints.setAttribute('d', frame.glints)
      root.style.setProperty('--ink-shape', 'path("' + path + '")')
      outline.setAttribute('d', path)
      bevel.setAttribute('d', path)
      shine.setAttribute('d', path)
      droplets.forEach((coords, i) => {
        const radius = (3 + (i % 3) * 2) * Math.sin(t * Math.PI)
        const [drop, glint] = drops[i]
        drop.setAttribute('transform', 'translate(' + coords + ')')
        drop.setAttribute('r', String(radius))
        glint.setAttribute('transform', 'translate(' + coords + ') translate(-1,-1.5)')
        glint.setAttribute('r', String(radius * 0.19))
      })
    },
  }
}

export function ThemeSwitch({
  dark,
  reduced,
  toggleTheme,
  labelled,
}: Appearance & { labelled?: boolean }) {
  const track = useRef<HTMLSpanElement>(null)
  const cancel = useRef<Cancel | undefined>(undefined)
  const latest = useRef({ dark, toggleTheme })
  useLayoutEffect(() => {
    latest.current = { dark, toggleTheme }
  }, [dark, toggleTheme])
  useEffect(() => {
    if (reduced) cancel.current?.()
    return () => cancel.current?.()
  }, [reduced])
  function switchMode(button: HTMLButtonElement) {
    running?.()
    // Interrupting a pending transition may have synchronously changed the
    // theme. Use that committed value for the next click, even in a burst.
    const { dark, toggleTheme } = latest.current
    const motion = root.dataset.motion
    if (reduced || document.hidden) {
      toggleTheme()
      return
    }
    const subtle = motion === 'subtle'
    if (
      !document.startViewTransition ||
      !CSS.supports('clip-path', 'path("M0 0 Z")') ||
      navigator.hardwareConcurrency <= 2
    ) {
      // A thumb only needs CSS, even on browsers without view transitions.
      if (!subtle) button.dataset.pop = dark ? 'light' : 'dark'
      toggleTheme()
      return
    }
    const hit = button.getBoundingClientRect()
    const rect = track.current?.getBoundingClientRect() ?? hit
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40
    const rim = subtle ? null : createRim(x, y, dark)
    const draw = (progress: number) => {
      const t = dark ? 1 - progress : progress
      if (rim) rim.draw(x, y, reach, t)
      else
        root.style.setProperty('--ink-shape', 'circle(' + reach * t + 'px at ' + x + 'px ' + y + 'px)')
    }
    // Keep the thumb visible over either snapshot while the mask travels.
    button.dataset.switching = dark ? 'light' : 'dark'
    root.dataset.ink = dark ? 'out' : 'in'
    draw(0)
    let switched = false
    const apply = () => {
      if (switched) return
      switched = true
      flushSync(toggleTheme)
    }
    const clear = () => {
      rim?.svg.remove()
      delete root.dataset.ink
      delete button.dataset.switching
      root.style.removeProperty('--ink-shape')
    }
    let transition: ViewTransition
    try {
      transition = document.startViewTransition(apply)
    } catch {
      clear()
      apply()
      return
    }
    // Some browsers hit-test the frozen root while taking a snapshot.
    // Replay only taps on this toggle, never clicks on other page content.
    const repeat = (event: MouseEvent) => {
      if (
        event.target === root &&
        !event.defaultPrevented &&
        event.button === 0 &&
        event.clientX >= hit.left &&
        event.clientX <= hit.right &&
        event.clientY >= hit.top &&
        event.clientY <= hit.bottom
      )
        switchMode(button)
    }
    let stopTimeline: Cancel | undefined
    const stop = () => {
      if (running !== stop) return
      window.clearTimeout(deadline)
      cancel.current = running = undefined
      stopTimeline?.()
      clear()
      window.removeEventListener('click', repeat)
      window.removeEventListener('resize', stop)
      document.removeEventListener('visibilitychange', stop)
      transition.skipTransition()
      apply()
    }
    // Release the snapshot even if a slow GPU stalls the frame callbacks.
    const deadline = window.setTimeout(stop, 2200)
    running = cancel.current = stop
    window.addEventListener('click', repeat)
    window.addEventListener('resize', stop)
    document.addEventListener('visibilitychange', stop)
    transition.finished.then(stop, stop)
    Promise.all([import('gsap'), transition.ready])
      .then(([{ gsap }]) => {
        if (running !== stop) return
        const drop = { t: 0 }
        const timeline = gsap.timeline({
          onComplete: stop,
          onUpdate: () => draw(drop.t),
        })
        if (subtle) timeline.to(drop, { t: 1, duration: 0.24, ease: 'power1.out' })
        else
          timeline.to(drop, { t: 0.066, duration: 0.14, ease: 'power1.out' }).to(drop, {
            t: 1,
            duration: motion === 'cinematic' ? 1.16 : 0.96,
            ease: dark ? 'power1.inOut' : 'sine.inOut',
          })
        stopTimeline = () => timeline.kill()
      })
      .catch(stop)
  }
  return (
    <button
      type="button"
      className="tone-btn"
      onAnimationEnd={(event) => {
        if (event.animationName === 'gel-thumb') delete event.currentTarget.dataset.pop
      }}
      data-tone={dark ? 'dark' : 'light'}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      onClick={(event) => switchMode(event.currentTarget)}
    >
      <span className="tone-track" aria-hidden="true" ref={track}>
        <span className="tone-thumb">{dark ? <Moon size={16} /> : <Sun size={17} />}</span>
      </span>
      {labelled && <span className="tone-label">{dark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  )
}
