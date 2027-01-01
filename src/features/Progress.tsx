import { ActivityChart } from '../design/ActivityChart'
import { useState } from 'react'
import { pageLabel, type Page } from '../contract'
import { displayDate, modules, scheduled, shift, type Entry } from '../model'
import { mark, agendaRows } from '../organize'
import type { Context } from '../workspace'
import { taskDay } from '../today'
import './progress.css'

const metrics: Partial<Record<Page, string>> = {
  Planner: 'Tasks completed',
  Calendar: 'Scheduled items',
  Notes: 'Notes created',
  Collections: 'Memories saved',
  Wardrobe: 'Garments and outfits saved',
  Shopping: 'Wishes saved',
  Entertainment: 'Titles added',
}
function activityWeek(page: Page, rows: Entry[], profile: Entry, end: string) {
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: profile.zone })
  const days = Array.from({ length: 7 }, (_, i) => ({ day: shift(end, i - 6), value: 0 }))
  for (const r of page === 'Calendar' ? agendaRows(rows) : rows) {
    if ((modules[r.kind] !== page && profile.hidden?.includes(modules[r.kind])) || mark(r, 'archive'))
      continue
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
    const stamp = Date.parse(r.created || '')
    const date =
      page === 'Planner'
        ? taskDay(r, local)
        : page === 'Calendar'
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
  const points = activityWeek(page, rows, profile, shift(day, offset))
  const total = points.reduce((sum, p) => sum + p.value, 0)
  const caption = displayDate(points[0].day) + ' – ' + displayDate(points[6].day)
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
            }}
          >
            ←
          </button>
          <button
            aria-label="Next seven days"
            disabled={offset === 0}
            onClick={() => {
              setOffset(offset + 7)
            }}
          >
            →
          </button>
        </div>
      </div>
      <ActivityChart points={points} />
      {!total && <small>No activity in this period.</small>}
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
