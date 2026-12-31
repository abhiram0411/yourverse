import { useId, useState } from 'react'
import { displayDate } from '../model'
import './activity-chart.css'

type Point = { day: string; value: number }
const weekday = (day: string) => new Date(day + 'T12:00').toLocaleDateString('en', { weekday: 'short' })

export function ActivityChart({ points }: { points: Point[] }) {
  const gradient = useId()
  const [selected, select] = useState<string>()
  const peak = Math.max(1, ...points.map((point) => point.value))
  const active = points.find((point) => point.day === selected) ?? points[points.length - 1]
  const height = (value: number) => 94 - (value / peak) * 84
  const path = points
    .map(({ value }, i) => (i ? 'L' : 'M') + (i * 100 + 50) + ' ' + height(value))
    .join(' ')
  const days = points.filter((p) => p.value > 0).length
  return (
    <div className="activity-plot">
      <div className="between">
        <output>
          {displayDate(active.day)} · <strong>{active.value}</strong>
        </output>
        <small className="muted">
          {days} active {days === 1 ? 'day' : 'days'}
        </small>
      </div>
      <div className="activity-bars">
        <svg viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".24" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={path + ' L650 100 L50 100 Z'} fill={'url(#' + gradient + ')'} />
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {points.map(({ day, value }) => (
          <button
            key={day}
            aria-pressed={day === active.day}
            aria-label={weekday(day) + ' ' + displayDate(day) + ' · ' + value}
            onClick={() => select(day)}
            onFocus={() => select(day)}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') select(day)
            }}
          >
            <span style={{ top: height(value) + '%' }} />
            <time dateTime={day}>{weekday(day)}</time>
          </button>
        ))}
      </div>
    </div>
  )
}
