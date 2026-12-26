import { useEffect, useRef, useState } from 'react'
import { Dumbbell, Pause, Play, RotateCcw } from 'lucide-react'
import { drawExercise, findExercise, type Exercise } from './exerciseMedia'
import './exercise-demo.css'

export function ExerciseThumb({ name }: { name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const exercise = findExercise(name)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (context && exercise) drawExercise(context, exercise, exercise.motion === 'burpee' ? 0.19 : 0.34)
  }, [exercise])
  if (!exercise)
    return (
      <span className="exercise-thumb" aria-hidden="true">
        <Dumbbell size={20} />
      </span>
    )
  return <canvas className="exercise-thumb" ref={canvas} aria-hidden="true" width="144" height="144" />
}

function prefersStill() {
  return (
    document.documentElement.dataset.motion === 'reduced' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function Player({ exercise }: { exercise: Exercise }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const phase = useRef(0)
  const [playing, setPlaying] = useState(() => !prefersStill())
  const [visible, setVisible] = useState(!document.hidden)
  const duration = exercise.motion === 'burpee' ? 5200 : exercise.motion === 'jack' ? 1950 : 3400

  useEffect(() => {
    const el = canvas.current!
    let inView = true
    const update = () => setVisible(inView && !document.hidden)
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting
            update()
          })
        : null
    observer?.observe(el)
    document.addEventListener('visibilitychange', update)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    function pauseIfNeeded() {
      if (prefersStill()) setPlaying(false)
    }
    motion.addEventListener('change', pauseIfNeeded)
    const setting = new MutationObserver(pauseIfNeeded)
    setting.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    return () => {
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', pauseIfNeeded)
      observer?.disconnect()
      setting.disconnect()
    }
  }, [])

  useEffect(() => {
    const el = canvas.current!
    const context = el.getContext('2d')
    if (!context) return
    drawExercise(context, exercise, phase.current)
    if (!playing || !visible) return

    // Only the illustration is captured. The canvas stays visible until the
    // first video frame is ready and also handles browsers without playback.
    const player = video.current!
    let stream: MediaStream | undefined
    let frame = 0
    let disposed = false
    const detach = () => {
      stream?.getTracks().forEach((track) => track.stop())
      stream = undefined
      player.hidden = true
      player.pause()
      player.srcObject = null
    }
    try {
      if (el.captureStream) {
        stream = el.captureStream(30)
        player.srcObject = stream
        player.play().then(
          () => {
            if (!disposed) player.hidden = false
          },
          () => {
            if (!disposed) detach()
          },
        )
      }
    } catch {
      detach()
    }

    let previous = performance.now()
    const render = (now: number) => {
      if (!slider.current) return
      const dt = now - previous
      if (dt >= 1000 / 30 - 1) {
        phase.current = (phase.current + Math.min(100, dt) / duration) % 1
        previous = now
        drawExercise(context, exercise, phase.current)
        slider.current.value = String(Math.round(phase.current * 1000))
      }
      frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      detach()
    }
  }, [playing, exercise, duration, visible])

  function seek(position: number, play = false) {
    phase.current = position / 1000
    slider.current!.value = String(position)
    setPlaying(play)
    const context = canvas.current?.getContext('2d')
    if (context) drawExercise(context, exercise, phase.current)
  }
  return (
    <div role="group" aria-label={exercise.name + ' demonstration'} className="exercise-demo">
      <div className="exercise-film" aria-hidden="true">
        <canvas ref={canvas} width="800" height="500" />
        <video ref={video} muted playsInline hidden />
      </div>
      <div className="exercise-transport">
        <button
          type="button"
          aria-label={playing ? 'Pause demonstration' : 'Play demonstration'}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          defaultValue={0}
          ref={slider}
          aria-label="Demonstration position"
          onChange={(e) => seek(e.currentTarget.valueAsNumber)}
        />
        <button type="button" aria-label="Replay demonstration" onClick={() => seek(0, true)}>
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  )
}

export function ExerciseDemo({ name }: { name: string }) {
  const exercise = findExercise(name)
  if (!exercise) return <p className="muted">No video is available for this custom exercise.</p>
  return <Player key={exercise.name} exercise={exercise} />
}

// Front and rear pairs share a silhouette. Highlighted areas are also
// available by name to screen readers and in the routine's muscle breakdown.
export function MuscleMap({ muscles }: { muscles: string[] }) {
  const selected = new Set(muscles)
  const region = (...areas: string[]) =>
    selected.has('Full Body') || areas.some((area) => selected.has(area))
      ? 'var(--accent)'
      : 'var(--exercise-body)'
  return (
    <svg
      viewBox="0 0 216 186"
      className="muscle-map"
      role="img"
      aria-label={selected.size ? 'Muscles trained: ' + [...selected].join(', ') : 'No muscles selected'}
      stroke="var(--surface)"
      strokeWidth="1.3"
      strokeLinejoin="round"
      fill="var(--exercise-body)"
    >
      {[false, true].map((back) => (
        <g key={String(back)} transform={back ? 'translate(162 4)' : 'translate(54 4)'}>
          <path d="M-9 10 Q-10 0 0 0 T9 10 Q9 18 4 21 L5 25 H-5 L-4 21 Q-9 18-9 10Z" />
          {[-1, 1].map((s) => (
            <g key={s} transform={'scale(' + s + ' 1)'}>
              <path
                fill={back ? region('Upper Back', 'Back') : 'var(--exercise-body)'}
                d="M0 22 L5 20 Q6 26 21 28 L0 34Z"
              />
              <path fill={region('Shoulders')} d="M16 29 Q30 25 31 44 Q27 43 23 48 Q23 36 16 29Z" />
              <path
                fill={back ? region('Triceps', 'Arms') : region('Biceps', 'Arms')}
                d="M23 48 L31 42 Q36 52 34 62 L28 63 Q22 56 23 48Z"
              />
              <path
                fill={region('Forearms', 'Arms')}
                d="M28 63 L35 61 Q40 68 41 84 L37 86 Q30 78 28 63Z"
              />
              <path d="M36 86 L42 83 47 91 45 92 44 99 39 97Z" />
              {back ? (
                <>
                  <path fill={region('Upper Back', 'Back')} d="M0 31 L17 28 24 42 1 57Z" />
                  <path fill={region('Lats', 'Back')} d="M1 56 L24 42 Q21 60 13 68 L2 73Z" />
                  <path fill={region('Lower Back', 'Back')} d="M0 70 L13 63 17 82 0 90Z" />
                  <path fill={region('Glutes', 'Legs')} d="M0 84 Q8 76 17 79 L20 98 Q7 103 1 97Z" />
                  <path fill={region('Hamstrings', 'Legs')} d="M2 99 Q13 103 20 97 L18 126 9 130Z" />
                </>
              ) : (
                <>
                  <path fill={region('Chest')} d="M0 31 L16 29 Q23 35 23 48 Q12 53 1 49Z" />
                  <path fill={region('Core', 'Abs')} d="M0 49 L12 51 10 77 1 88Z" />
                  <path fill={region('Core', 'Obliques')} d="M12 51 L22 48 15 67 17 78 9 82Z" />
                  <path d="M0 59 H11 M0 68 H10" fill="none" />
                  <path d="M0 88 L16 76 18 95 2 99Z" />
                  <path
                    fill={region('Quadriceps', 'Legs')}
                    d="M16 78 Q25 95 18 126 L10 127 Q5 116 3 100Z"
                  />
                  <path d="M10 125 L18 123 18 131 12 132Z" />
                </>
              )}
              <path
                fill={back ? region('Calves', 'Legs') : region('Legs')}
                d="M10 130 L18 126 Q25 138 20 149 L19 166 15 167 Q8 146 10 130Z"
              />
              <path d="M14 165 L20 165 26 175 Q26 179 13 176Z" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
