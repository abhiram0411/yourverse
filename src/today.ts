import { agendaRows, mark, changeTag } from './organize'
import { modules, scheduled, shift, type Entry } from './model'
import type { Page } from './contract'

export function dayPlan(
  rows: Entry[],
  enabled: Page[],
  today: string,
  now: number,
  time = '00:00',
  zone?: string,
) {
  const shown = agendaRows(rows).filter((r) => enabled.includes(modules[r.kind]))
  const active = shown.find((r) => r.kind === 'workouts' && r.status === 'Active')
  const upcoming = shown
    .filter(
      (r) =>
        scheduled(r) &&
        !r.done &&
        !r.dismissed &&
        ['tasks', 'events', 'workouts'].includes(r.kind) &&
        r.status !== 'Completed' &&
        (r.kind !== 'events' ||
          r.day! > today ||
          (r.day === today && (!r.ends || r.ends.slice(0, 5) > time))) &&
        (!r.snooze || Date.parse(r.snooze) <= now),
    )
    .sort((a, b) => (a.day! + (a.clock || '')).localeCompare(b.day! + (b.clock || '')))
  const next = active ?? upcoming[0]
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: zone })
  const week = Array.from({ length: 7 }, (_, i) => ({
    day: shift(today, i - 6),
    tasks: 0,
    workouts: 0,
    meals: 0,
  }))
  const dates = new Map(week.map((d) => [d.day, d]))
  const counts = new Map<string, number>()
  for (const r of rows) {
    const key =
      r.kind === 'tasks' && r.done
        ? 'tasks'
        : r.kind === 'workouts' && r.status === 'Completed'
          ? 'workouts'
          : r.kind === 'foods' && r.status === 'Consumed'
            ? 'meals'
            : null
    if (!key || mark(r, 'archive')) continue
    const day = key === 'tasks' ? taskDay(r, local) : r.day
    if (!day || day > today) continue
    // The personal record survives hiding or rearranging a dashboard card.
    counts.set(day, (counts.get(day) ?? 0) + 1)
    const point = dates.get(day)
    if (point && enabled.includes(modules[r.kind])) point[key]++
  }
  const agenda = shown
    .filter((r) => scheduled(r) && r.kind !== 'tasks' && r.day === today)
    .sort((a, b) => (a.clock || '').localeCompare(b.clock || ''))
  return { next, week, agenda, progress: progressFor(counts, today) }
}

// Preserve the completion day when an overdue task is finished or edited later.
export function recordCompletion(row: Entry, today: string, prior?: Entry, zone?: string) {
  if (row.kind !== 'tasks' || row.remove) return row
  if (!row.done && !mark(row, 'completedOn')) return row
  // Stamp older records from the version before this edit changes updated.
  const day = prior?.done ? taskDay(prior, new Intl.DateTimeFormat('sv-SE', { timeZone: zone })) : today
  const stamped = changeTag(row, 'completedOn', row.done ? day || today : '')
  return stamped.tags.length <= 500 ? stamped : row
}

export function taskDay(row: Entry, local: Intl.DateTimeFormat) {
  const saved = mark(row, 'completedOn')
  if (/^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved
  const stamp = Date.parse(row.updated ?? '')
  return Number.isFinite(stamp) ? local.format(stamp) : row.day
}

export const medals = [
  { name: 'silver', days: 3 },
  { name: 'gold', days: 7 },
  { name: 'diamond', days: 21 },
] as const

function progressFor(counts: Map<string, number>, today: string) {
  let streak = 0
  let date = counts.has(today) ? today : shift(today, -1)
  while (counts.has(date)) {
    streak++
    date = shift(date, -1)
  }
  const start = shift(today, -13)
  let points = 0
  let recent = 0
  for (const [day, count] of counts) {
    points += Math.min(3, count) * 10
    if (day >= start) recent++
  }
  const days = counts.size
  const earned = medals.filter((m) => days >= m.days)
  const tier = earned.at(-1)?.name ?? ('cookie' as const)
  return {
    streak,
    points,
    days,
    tier,
    strength: Math.min(recent / 10, 1),
    earned: earned.length,
    today: counts.get(today) || 0,
  }
}
export type Progress = ReturnType<typeof progressFor>
