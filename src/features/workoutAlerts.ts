import { changeTag, mark } from '../organize'
import type { Entry, SetLog } from '../model'
import { duration, elapsed } from './activity'

const namesKey = (profile: Entry) => 'yourverse:show-exercise:' + profile.id
export function showWorkoutNames(profile: Entry) {
  try {
    return localStorage.getItem(namesKey(profile)) === 'yes'
  } catch {
    return false
  }
}
export function setWorkoutNames(profile: Entry, enabled: boolean) {
  if (enabled) localStorage.setItem(namesKey(profile), 'yes')
  else localStorage.removeItem(namesKey(profile))
}

export function logSet(row: Entry, index: number, updated: SetLog, now: number) {
  const sets = (row.sets || []).map((s, i) => (i === index ? updated : s))
  const next = { ...row, sets }
  if (row.sets?.[index].actual) return next
  let first = index
  while (
    first > 0 &&
    sets[first].rest == null &&
    !sets[first].note &&
    !sets[first].muscle &&
    !sets[first].equipment &&
    sets[first].exercise.trim().toLowerCase() === sets[first - 1].exercise.trim().toLowerCase()
  )
    first--
  const seconds = sets[first]?.rest || 0
  const until =
    seconds > 0 && seconds <= 600 && sets.some((s) => !s.actual) ? String(now + seconds * 1000) : ''
  return changeTag(next, 'restUntil', until)
}

export function workoutStatus(row: Entry, now: number, names: boolean) {
  const sets = row.sets || []
  const i = sets.findIndex((s) => !s.actual)
  const exercise =
    i < 0
      ? 'All sets logged'
      : (names ? sets[i].exercise + ' · ' : '') + 'Set ' + (i + 1) + ' of ' + sets.length
  const ms = elapsed(row, now)
  const deadline = Number(mark(row, 'restUntil')) || 0
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000))
  const done = deadline > 0 && !remaining && now - deadline < 60000
  const time = duration(Math.floor(ms / 15000) * 15000)
  const rest = remaining
    ? 'Rest · ' + Math.ceil(remaining / 5) * 5 + ' s'
    : done
      ? 'Rest complete · Start next set'
      : ''
  const message = [names ? row.title : 'Workout', time, exercise, rest].filter(Boolean).join(' · ')
  return { ms, exercise, deadline, remaining, done, message }
}
