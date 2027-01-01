import { due, modules, type Entry } from './model'
import { agendaRows, mark } from './organize'

export const currencies = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD']
export const targets = { calories: 'Calories (kcal)', protein: 'Protein (g)', water: 'Water (ml)' }
export const sizes = [
  'Top size',
  'Trouser size',
  'Shoe size and region',
  'Chest (cm)',
  'Waist (cm)',
  'Hip (cm)',
  'Inseam (cm)',
]
export const schedules = ['Water', 'Breakfast', 'Lunch', 'Dinner', 'Workout', 'Task', 'Event']
type Options = Record<string, string>
const fields = new Set([...currencies, ...Object.keys(targets), ...sizes, ...schedules, 'alerts'])
// A versioned suffix in the private profile preserves earlier notes and travels
// with the normal revision check, export, and deletion across all adapters.
const separator = '\n@vyra/preferences/1 '
function decode(profile: Entry) {
  const text = profile.notes || ''
  const i = text.lastIndexOf(separator)
  const values: Options = {}
  if (i !== -1) {
    try {
      const parsed: unknown = JSON.parse(text.slice(i + separator.length))
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed)) {
          if (!fields.has(k) || typeof v !== 'string' || v.length > 60)
            return { text, values: {} as Options }
          values[k] = v
        }
        return { text: text.slice(0, i), values }
      }
    } catch {
      /* Preserve unrecognized user text verbatim. */
    }
  }
  return { text, values }
}
export const preferences = (row: Entry) => decode(row).values
export function withPreferences(profile: Entry, changes: Options) {
  const { text, values } = decode(profile)
  for (const [key, value] of Object.entries(changes)) {
    if (!fields.has(key) || value.length > 60) throw Error('Check your preferences and try again.')
    if (value.trim()) values[key] = value.trim()
    else delete values[key]
  }
  const notes = text + (Object.keys(values).length ? separator + JSON.stringify(values) : '')
  if (notes.length > 10000) throw Error('These preferences exceed the available profile space.')
  return { ...profile, notes: notes || undefined }
}
const scheduleKey: Partial<Record<Entry['kind'], string>> = {
  workouts: 'Workout',
  tasks: 'Task',
  events: 'Event',
}
export function reminders(rows: Entry[], profile: Entry, today: string, time: string) {
  if (!profile.reminders) return []
  const options = preferences(profile)
  return agendaRows(rows).filter((r) => {
    if (r.kind !== 'captures' && profile.hidden?.includes(modules[r.kind])) return false
    const explicit = Number(mark(r, 'remindAt'))
    if (explicit > 0)
      return (
        !r.done &&
        !r.dismissed &&
        !mark(r, 'archive') &&
        !['Completed', 'Purchased', 'Archived'].includes(r.status || '') &&
        Math.max(explicit, r.snooze ? Date.parse(r.snooze) : 0) <= Date.now()
      )
    const key = scheduleKey[r.kind]
    if (key && options[key] === 'off') return false
    const clock = (key && options[key]) || r.clock
    return due({ ...r, clock }, today, time)
  })
}
export function wishTotals(rows: Entry[], options: Options) {
  return currencies.flatMap((currency) => {
    const active = rows.filter(
      (r) =>
        r.kind === 'wishes' &&
        r.currency === currency &&
        !['Purchased', 'Archived'].includes(r.status || ''),
    )
    const sum = active.reduce((n, r) => n + (r.price ?? 0), 0)
    const budget = options[currency]
    return active.length || budget
      ? [
          {
            currency,
            sum,
            unknown: active.filter((r) => r.price == null).length,
            remaining: budget ? Number(budget) - sum : undefined,
          },
        ]
      : []
  })
}
