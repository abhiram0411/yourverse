import { it, expect } from 'vitest'
import { blank, defaultProfile, matches } from '../src/model'
import { changeTag, performance, plainTags, mark, agendaRows } from '../src/organize'
import { preferences, withPreferences, reminders, wishTotals } from '../src/preferences'
import { linkDetails } from '../src/features/product'

it('round trips optional private profile settings without replacing earlier text', () => {
  const p = { ...defaultProfile(), notes: 'existing notes\nkeep' }
  const updated = withPreferences(p, { INR: '900', Water: '13:11', 'Top size': 'M' })
  expect(preferences(updated)).toEqual({ INR: '900', Water: '13:11', 'Top size': 'M' })
  expect(withPreferences(updated, { INR: '', Water: '', 'Top size': '' })).toEqual(p)
  expect(() => withPreferences(p, { other: 'secret' })).toThrow()
})
it('separates known and missing prices by currency and ignores closed purchases', () => {
  const wishes = [
    blank('wishes', { currency: 'INR', price: 100 }),
    blank('wishes', { currency: 'INR' }),
    blank('wishes', { currency: 'INR', status: 'Purchased', price: 300 }),
    blank('wishes', { currency: 'USD', price: 270 }),
  ]
  expect(wishTotals(wishes, { INR: '80' })).toEqual([
    { currency: 'INR', sum: 100, unknown: 1, remaining: -20 },
    { currency: 'USD', sum: 270, unknown: 0, remaining: undefined },
  ])
})
it('excludes rest, skipped and logged plans from reminders and respects the configured hour', () => {
  const day = '2026-12-16'
  const p = withPreferences(defaultProfile(), { Workout: '17:00', Task: 'off' })
  const exercise = { exercise: 'Row', reps: 8, weight: 10, actual: false }
  const plan = blank('workouts', { day, sets: [exercise], clock: '10:00', status: 'Planned' })
  const log = changeTag(
    blank('workouts', {
      day,
      status: 'Completed',
      sets: [{ ...exercise, exercise: 'Press', actual: true }],
    }),
    'plan',
    plan.id,
  )
  expect(performance(plan, [log])).toBe('Modified')
  expect(agendaRows([plan, log])).toEqual([log])
  const rest = changeTag(blank('workouts', { day, status: 'Planned', sets: [] }), 'rest', 'yes')
  expect(reminders([plan, rest], p, day, '17:00')).toEqual([])
  expect(reminders([changeTag(plan, 'skipped', 'yes')], p, day, '17:00')).toEqual([])
  const rows = [plan, blank('tasks', { day })]
  expect(reminders(rows, p, day, '15:00')).toEqual([])
  expect(reminders(rows, p, day, '17:00')).toEqual([plan])
  expect(reminders(rows, { ...p, reminders: false }, day, '17:00')).toEqual([])
})
it('keeps ordinary tags, international folder names and cross-module references separate', () => {
  const note = blank('notes', { tags: 'weekend trip' })
  const tagged = changeTag(changeTag(note, 'folder', 'New Delhi / दिल्ली'), 'link', 'entry')
  expect(plainTags(tagged)).toBe(note.tags)
  expect(mark(tagged, 'folder')).toBe('New Delhi / दिल्ली')
  expect(mark(tagged, 'link')).toBe('entry')
})
it('only imports explicit shared details with known currency, type and safe protocol', () => {
  expect(linkDetails('https://shop.example/bag?price=40.25&currency=inr&name=Gym+bag')).toMatchObject({
    title: 'Gym bag',
    offer: { price: '40.25', currency: 'INR' },
  })
  expect(linkDetails('https://shop.example/bag?price=230')).toMatchObject({
    title: '',
    offer: undefined,
  })
  expect(linkDetails('javascript:alert(1)')).toBeUndefined()
  expect(linkDetails('https://example.com/?type=Series&year=2020')).toMatchObject({
    year: 2020,
    category: 'Series',
  })
})

it('prefers similar saved outfits only when personalization is enabled', () => {
  const top = blank('inventory', { garment: 'Top', color: 'blue', quantity: 1, status: 'Available' })
  const pants = blank('inventory', {
    garment: 'Bottom',
    color: 'grey',
    quantity: 1,
    status: 'Available',
  })
  const shorts = blank('inventory', {
    garment: 'Bottom',
    color: 'red',
    quantity: 1,
    status: 'Available',
  })
  const old = blank('inventory', { ...shorts, id: crypto.randomUUID(), status: 'Unavailable' })
  const saved = blank('outfits', { pieces: [top.id, old.id] })
  const rows = [top, pants, shorts, old, saved]
  expect(matches(rows, '', '')[0].pieces).toEqual([top, pants])
  expect(matches(rows, '', '', true)[0].pieces).toEqual([top, shorts])
})
it('keeps personal capture reminders when Supermemory is hidden from navigation', () => {
  const entry = changeTag(blank('captures'), 'remindAt', String(Date.now() - 60000))
  expect(
    reminders(
      [entry],
      { ...defaultProfile(), reminders: true, hidden: ['Collections'] },
      '2027-01-01',
      '08:00',
    ),
  ).toEqual([entry])
})
