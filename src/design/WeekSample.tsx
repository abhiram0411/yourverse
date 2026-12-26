import { useState } from 'react'
import { CircleCheckBig, Dumbbell, Wallet } from 'lucide-react'
import './week-sample.css'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const series = [
  {
    name: 'Tasks',
    icon: CircleCheckBig,
    unit: 'tasks completed',
    scale: 8,
    values: [4, 7, 2, 6, 3, 5, 2],
    previous: [2, 4, 5, 3, 2, 4, 3],
  },
  {
    name: 'Training',
    icon: Dumbbell,
    unit: 'minutes trained',
    scale: 60,
    values: [0, 28, 45, 0, 33, 0, 27],
    previous: [20, 0, 32, 0, 0, 47, 10],
  },
  {
    name: 'Spending',
    icon: Wallet,
    unit: 'spent',
    scale: 1200,
    values: [120, 360, 180, 460, 210, 1050, 650],
    previous: [90, 590, 400, 350, 610, 730, 260],
  },
]

// Centre the path on each day's button, with a horizontal tangent at every observation.
function line(values: number[], scale: number) {
  const y = values.map((value) => 100 - (value / scale) * 100)
  return y.reduce(
    (path, height, i) =>
      i === 0
        ? 'M50 ' + height
        : path + ` C${i * 100} ${y[i - 1]} ${i * 100} ${height} ${i * 100 + 50} ${height}`,
    '',
  )
}

export function WeekSample() {
  const [metric, choose] = useState(0)
  const [day, select] = useState(6)
  const [compare, toggle] = useState(true)
  const { name, unit, scale, values, previous } = series[metric]
  const format = (n: number) => (name === 'Spending' ? '₹' : '') + n.toLocaleString('en-IN')
  const total = (points: number[]) => format(points.reduce((sum, n) => sum + n, 0))
  const path = line(values, scale)
  const date = (i: number) => days[i] + ', ' + (i + 7) + ' Dec'
  return (
    <section className="guide" aria-labelledby="guide-title">
      <div className="week-intro">
        <div>
          <p>Sample week · 7–13 Dec 2026</p>
          <h2 id="guide-title">
            A week at a <em>glance</em>
          </h2>
        </div>
        <div role="group" aria-label="Sample metrics" className="week-metrics">
          {series.map(({ name, icon: Icon }, i) => (
            <button key={name} onClick={() => choose(i)} aria-pressed={i === metric}>
              <Icon size={18} aria-hidden="true" />
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="week-analysis">
        <div className="week-readout">
          <div aria-live="polite" aria-atomic="true">
            <p>{date(day)}</p>
            <p className="week-value">
              <strong>{format(values[day])}</strong> {unit}
            </p>
          </div>
          <div className="week-totals">
            <p>
              This week <b>{total(values)}</b>
            </p>
            <button
              onClick={() => toggle(!compare)}
              aria-pressed={compare}
              title={compare ? 'Hide last week’s line' : 'Show last week’s line'}
            >
              Last week <b>{total(previous)}</b>
            </button>
          </div>
        </div>
        <div className="week-plot" role="group" aria-label={'Daily ' + name.toLowerCase()}>
          <svg viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="week-wash" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".28" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <path d={path + ' L650 100 H50 Z'} fill="url(#week-wash)" />
            {compare && (
              <path
                d={line(previous, scale)}
                fill="none"
                stroke="var(--muted)"
                strokeDasharray="3 6"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path
              d={path}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {[scale, scale / 2, 0].map((value, i) => (
            <span className="week-axis" key={value} style={{ top: i * 50 + '%' }} aria-hidden="true">
              {format(value)}
            </span>
          ))}
          {days.map((label, i) => (
            <button
              key={label}
              aria-label={label.slice(0, 3) + ' · ' + date(i)}
              aria-pressed={day === i}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') select(i)
              }}
              onFocus={() => select(i)}
              onClick={() => select(i)}
            >
              <i style={{ top: 100 - (values[i] / scale) * 100 + '%' }} />
              <span>{label.slice(0, 3)}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
