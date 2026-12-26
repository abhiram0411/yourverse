import { shift, type Entry, type SetLog } from '../model'
import { exercises, findExercise } from './exerciseMedia'

export type Movement = { name: string; muscle: string; equipment: string }
export type Group = { start: number; sets: SetLog[] }
export type Performance = { id: string; day: string; units: string; sets: SetLog[] }
export const normalize = (name: string) => name.trim().toLowerCase()

// Consecutive sets share a card. Never reorder stored sets during a read.
export function groupSets(sets: SetLog[]) {
  const groups: Group[] = []
  sets.forEach((set, start) => {
    const last = groups.at(-1)
    if (
      last &&
      normalize(last.sets[0].exercise) === normalize(set.exercise) &&
      !set.note &&
      set.rest == null &&
      !set.muscle &&
      !set.equipment
    )
      last.sets.push(set)
    else groups.push({ start, sets: [set] })
  })
  return groups
}

export function movementFor(set: SetLog): Movement {
  return (
    findExercise(set.exercise) ?? {
      name: set.exercise.trim(),
      muscle: set.muscle || '',
      equipment: set.equipment || '',
    }
  )
}

// A custom exercise follows the same privacy, export and deletion rules as the
// user's routines. There is no second list in device storage or a public feed.
export function catalogue(rows: Entry[]) {
  const list = new Map<string, Movement>(exercises.map((item) => [normalize(item.name), item]))
  for (const row of rows) {
    if (row.kind !== 'workouts') continue
    for (const set of row.sets || []) {
      const key = normalize(set.exercise)
      if (!key || findExercise(set.exercise)) continue
      if (!list.has(key) || (!list.get(key)?.muscle && set.muscle)) list.set(key, movementFor(set))
    }
  }
  return Array.from(list.values())
}

export function asSet(exercise: Movement, actual: boolean): SetLog {
  return {
    exercise: exercise.name,
    actual,
    reps: 0,
    weight: exercise.equipment === 'None' ? 0 : NaN,
    ...(exercise.muscle && { muscle: exercise.muscle }),
    ...(exercise.equipment && { equipment: exercise.equipment }),
  }
}

export function removeSet(group: Group, index: number) {
  const kept = group.sets.filter((_, i) => i !== index)
  if (index === 0 && kept.length) {
    const { rest, note, muscle, equipment } = group.sets[0]
    kept[0] = { ...kept[0], rest, note, muscle, equipment }
  }
  return kept
}

export function summary(groups: Group[]) {
  const totals = new Map<string, number>()
  let seconds = 0
  let sets = 0
  for (const group of groups) {
    const item = group.sets[0]
    const { name, muscle } = movementFor(item)
    if (!name) continue
    const count = group.sets.length
    seconds += 30 * count + (count - 1) * (item.rest || 0)
    sets += count
    const areas = [muscle, ...(findExercise(name)?.secondary || [])]
    for (const area of new Set(areas)) {
      if (area) totals.set(area, (totals.get(area) || 0) + count)
    }
  }
  return {
    count: groups.filter((group) => group.sets[0].exercise.trim()).length,
    sets,
    minutes: Math.ceil(seconds / 60),
    areas: Array.from(totals).sort((a, b) => b[1] - a[1]),
  }
}

export function historyFor(rows: Entry[], name: string, omit?: string): Performance[] {
  const key = normalize(name)
  if (!key) return []
  return rows
    .flatMap((row) => {
      if (row.kind !== 'workouts' || row.status !== 'Completed' || !row.day || row.id === omit) return []
      const sets = row.sets?.filter((s) => s.actual && normalize(s.exercise) === key)
      return sets?.length ? [{ id: row.id, day: row.day, units: row.units || 'kg', sets }] : []
    })
    .sort((a, b) => b.day.localeCompare(a.day))
}

export function weeklyPerformance(
  logs: Performance[],
  today: string,
  weeks: number,
  metric: string,
  units: string,
) {
  const start = shift(today, 1 - 7 * weeks)
  return Array.from({ length: weeks }, (_, i) => {
    const day = shift(start, i * 7)
    const end = shift(day, 6)
    const entries = logs.filter((x) => x.day >= day && x.day <= end)
    let value = 0
    for (const log of entries) {
      const factor = log.units === units ? 1 : log.units === 'lb' ? 0.45359237 : 1 / 0.45359237
      for (const s of log.sets) {
        if (metric === 'Top weight') value = Math.max(value, s.weight * factor)
        else if (metric === 'Volume') value += s.reps * s.weight * factor
        else value += metric === 'Sets' ? 1 : s.reps
      }
    }
    return { day, end, value: entries.length ? value : null }
  })
}
