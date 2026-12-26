import { expect, test } from 'vitest'
import { blank, defaultProfile } from '../src/model'
import { mark, changeTag } from '../src/organize'
import { reminders } from '../src/preferences'
import { logSet, workoutStatus } from '../src/features/workoutAlerts'
import { groupSets } from '../src/features/routineData'

test('rest follows the movement, counts wall time and ends after the last set', () => {
  const started = 1800000000000
  const target = { exercise: 'Bench Press (Barbell)', reps: 8, weight: 20, actual: false }
  const performed = { ...target, actual: true }
  const next = { ...target, exercise: 'Burpee', weight: 0 }
  const initial = changeTag(
    blank('workouts', { title: 'Saturday strength', status: 'Active',
      sets: [{ ...target, rest: 90 }, target, next] }),
    'started', String(started),
  )
  const row = logSet(initial, 1, performed, started + 45000)
  expect(mark(row, 'restUntil')).toBe(String(started + 135000))
  expect(workoutStatus(row, started + 60000, true)).toMatchObject({ remaining: 75, ms: 60000 })
  expect(workoutStatus(row, started + 60000, false).message).not.toContain('Bench Press')
  expect(workoutStatus(row, started + 60000, false).message).not.toContain(initial.title)
  expect(workoutStatus(row, started + 60000, true).message).toContain('00:01:00')
  expect(workoutStatus(row, started + 135000, true).done).toBe(true)
  expect(mark(logSet(row, 1, performed, started + 150000), 'restUntil')).toBe(mark(row, 'restUntil'))
  const last = logSet(row, 0, { ...performed, rest: 90 }, started + 180000)
  expect(workoutStatus(last, started + 270000, true).message).toContain('Burpee')
  const done = logSet(last, 2, { ...next, actual: true }, started + 290000)
  expect(mark(done, 'restUntil')).toBe('')
  expect(workoutStatus(done, started + 290000, true).message).toContain('All sets logged')
})

test('an explicit reminder in a non-calendar section respects hiding, snooze and dismissal', () => {
  const profile = defaultProfile()
  const note = changeTag(blank('notes'), 'remindAt', String(Date.now() - 1000))
  const getDue = (row: typeof note) => reminders([row], profile, '2026-12-26', '12:30')
  expect(getDue(note)).toEqual([note])
  expect(getDue({ ...note, dismissed: true })).toEqual([])
  expect(getDue({ ...note, snooze: new Date(Date.now() + 60000).toISOString() })).toEqual([])
  expect(getDue(changeTag(note, 'archive', 'yes'))).toEqual([])
  profile.hidden = ['Notes']
  expect(getDue(note)).toEqual([])
})

test('clearing the exercise name while editing keeps the sets in one group', () => {
  const set = { exercise: '', reps: 8, weight: 20, actual: false }
  expect(groupSets([set, set, { ...set, rest: 0 }]).map(g => g.sets.length)).toEqual([2, 1])
})
