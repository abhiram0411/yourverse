import { useState } from 'react'
import { pageLabel, type Page } from '../contract'
import { modules, scheduled, shift, type Entry } from '../model'
import { mark, agendaRows } from '../organize'
import type { Context } from '../workspace'
import './progress.css'

const metrics: Partial<Record<Page, string>> = {
  Planner: 'Tasks done by due date · undated by last update',
  Calendar: 'Scheduled items',
  Notes: 'Notes created',
  Inbox: 'Captures saved',
  Collections: 'Memories saved',
  Wardrobe: 'Garments and outfits saved',
  Shopping: 'Wishes saved',
  Entertainment: 'Titles added',
}
export function activityWeek(page: Page, rows: Entry[], profile: Entry, end: string) {
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: profile.zone })
  const days = Array.from({ length: 7 }, (_, i) => ({ day: shift(end, i - 6), value: 0 }))
  for (const r of page === 'Calendar' ? agendaRows(rows) : rows) {
    if (profile.hidden?.includes(modules[r.kind]) || mark(r, 'archive')) continue
    if (
      page === 'Calendar'
        ? !scheduled(r)
        : page === 'Collections'
          ? !['captures', 'discoveries', 'shows', 'notes'].includes(r.kind)
          : modules[r.kind] !== page
    )
      continue
    if (page === 'Planner' && (r.kind !== 'tasks' || !r.done)) continue
    if (r.kind === 'inventory' && !r.garment) continue
    const stamp = Date.parse((page === 'Planner' ? r.updated : r.created) || '')
    const date =
      page === 'Calendar' || (page === 'Planner' && r.day)
        ? r.day
        : Number.isFinite(stamp)
          ? local.format(stamp)
          : ''
    const point = days.find((d) => d.day === date)
    if (point) point.value++
  }
  return days
}

export function Progress({ ctx, day }: { ctx: Context; day: string }) {
  const { page, rows, profile } = ctx
  const [offset, setOffset] = useState(0)
  const [index, inspect] = useState<number>()
  const points = activityWeek(page, rows, profile, shift(day, offset))
  const total = points.reduce((sum, p) => sum + p.value, 0)
  const peak = Math.max(1, ...points.map((p) => p.value))
  const label = (date: string) =>
    new Date(date + 'T12:00Z').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })
  const caption = label(points[0].day) + ' – ' + label(points[6].day)
  const active = index == null ? null : points[index]
  const graph = (
    <div className="activity-body">
      <div className="between">
        <div>
          <strong>
            {total} · {caption}
          </strong>
          <p className="muted small">{metrics[page]}</p>
        </div>
        <div className="row">
          <button
            aria-label="Previous seven days"
            onClick={() => {
              setOffset(offset - 7)
              inspect(undefined)
            }}
          >
            ←
          </button>
          <button
            aria-label="Next seven days"
            disabled={offset === 0}
            onClick={() => {
              setOffset(offset + 7)
              inspect(undefined)
            }}
          >
            →
          </button>
        </div>
      </div>
      <div className="activity-bars">
        {points.map(({ day: date, value }, i) => (
          <button
            key={date}
            aria-pressed={i === index}
            aria-label={label(date) + ' · ' + value}
            onClick={() => inspect(i)}
            onFocus={() => inspect(i)}
            onPointerEnter={() => inspect(i)}
          >
            <span className="activity-track">
              <span style={{ height: (100 * value) / peak + '%' }} />
            </span>
            {label(date)}
          </button>
        ))}
      </div>
      <small aria-live="polite">
        {active
          ? label(active.day) + ' · ' + active.value
          : total
            ? 'Select a day for its count.'
            : 'No activity in this period.'}
      </small>
    </div>
  )
  return (
    <section className="trends activity" aria-label={pageLabel(page) + ' trends'}>
      {page === 'Planner' ? (
        <details>
          <summary>Progress · {total} done this week</summary>
          {graph}
        </details>
      ) : (
        graph
      )}
    </section>
  )
}
export function SavedTime({ row, zone }: { row: Entry; zone?: string }) {
  if (!row.created || !Number.isFinite(Date.parse(row.created))) return null
  return (
    <time className="muted small" dateTime={row.created}>
      Saved{' '}
      {new Intl.DateTimeFormat('en-IN', {
        timeZone: zone,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(new Date(row.created))}
    </time>
  )
}
