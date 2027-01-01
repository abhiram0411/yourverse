import { expect, it } from 'vitest'
import { normalizeLayout } from '../src/design/layout'
import { blank, matchesPurchase, shift } from '../src/model'
import { dayPlan, recordCompletion } from '../src/today'

it('restores new slots, drops invalid and duplicate names, and keeps hidden positions', () => {
  const clean = normalizeLayout({
    order: ['Calendar', 'Calendar', null, 'Bad'],
    pins: ['Finance', 'Calendar', 'Bad'],
    hidden: ['Finance'],
    rediscover: 'yes',
  })
  expect(clean).toEqual({
    order: ['Calendar', 'Planner', 'Fitness', 'Nutrition', 'Finance', 'Collections'],
    pins: ['Calendar'],
    hidden: ['Finance'],
    rediscover: false,
  })
  expect(normalizeLayout(clean)).toEqual(clean)
  expect(normalizeLayout(null)).toEqual(normalizeLayout({ order: 'old' }))
})

it('picks an active session first and never projects hidden, completed or snoozed items', () => {
  const today = '2026-01-02'
  const now = Date.parse(today)
  const active = blank('workouts', { status: 'Active', day: '2026-01-01' })
  const early = blank('events', { day: today, clock: '06:00' })
  const task = blank('tasks', { day: '2026-01-01' })
  const rows = [
    early,
    task,
    active,
    blank('tasks', { day: '2025-12-25', done: true }),
    blank('tasks', { day: '2025-12-28', snooze: '2026-01-03' }),
  ]
  expect(dayPlan(rows, ['Fitness', 'Planner', 'Calendar'], today, now).next).toBe(active)
  expect(dayPlan(rows, ['Planner', 'Calendar'], today, now).next).toBe(task)
  expect(dayPlan(rows, ['Calendar'], today, now).next).toBe(early)
  expect(dayPlan(rows, ['Home'], today, now).next).toBeUndefined()
})

it('counts only actual activity in the local seven-day window, including across years', () => {
  const today = '2026-01-02'
  const rows = [
    blank('workouts', { day: today, status: 'Completed' }),
    blank('foods', { day: today, status: 'Planned' }),
    blank('tasks', { day: '2025-12-27', done: true }),
    blank('tasks', { day: '2025-12-26', done: true }),
  ]
  const { week } = dayPlan(rows, ['Planner', 'Fitness', 'Nutrition'], today, Date.parse(today))
  expect(week[0]).toMatchObject({ day: '2025-12-27', tasks: 1 })
  expect(week[6]).toMatchObject({ workouts: 1, meals: 0 })
  expect(dayPlan(rows, ['Home'], today, 0).week[6].workouts).toBe(0)
})

it('excludes hidden summaries from both agenda and the active session', () => {
  const day = '2026-12-15'
  const workout = blank('workouts', { day, status: 'Active', title: 'Session' })
  const home = dayPlan([workout], ['Calendar'], day, 0)
  expect(home.next).toBeUndefined()
  expect(home.agenda).toEqual([])
})
it('rejects a changed receipt, even if the retry unchecks every linked record', () => {
  const wish = blank('wishes', { status: 'Purchased' })
  const item = blank('inventory', { wish: wish.id, quantity: 1, garment: 'Top' })
  const payment = blank('transactions', { wish: wish.id, amount: 1000, status: 'Expense' })
  const rows = [wish, item, payment]
  expect(matchesPurchase(rows, rows)).toBe(true)
  expect(matchesPurchase(rows, [wish])).toBe(false)
  expect(matchesPurchase(rows, [wish, item, { ...payment, amount: 1500 }])).toBe(false)
  expect(matchesPurchase(rows, [wish, { ...item, quantity: 2 }, payment])).toBe(false)
  expect(matchesPurchase([wish], [wish])).toBe(true)
})

it('leaves ended events on the agenda without ranking them before tomorrow', () => {
  const day = '2026-12-15'
  const upcoming = blank('tasks', { day: '2026-12-16' })
  const rows = [
    blank('events', { day: '2025-12-15' }),
    blank('events', { day, clock: '09:00', ends: '10:00:00' }),
    upcoming,
  ]
  const result = dayPlan(rows, ['Calendar', 'Planner'], day, Date.parse(day), '10:00')
  expect(result.next).toBe(upcoming)
  expect(result.agenda).toEqual([rows[1]])
})

it('counts real activity once, caps points and keeps yesterday’s streak until today ends', () => {
  const today = '2027-01-01'
  const logged = (offset: number) => blank('foods', { day: shift(today, offset), status: 'Consumed' })
  const rows = [
    logged(-1),
    logged(-2),
    logged(-4),
    logged(3),
    blank('tasks', { day: today, done: false }),
    blank('workouts', { day: today, status: 'Planned' }),
  ]
  const plan = () => dayPlan(rows, ['Fitness', 'Nutrition'], today, Date.parse(today)).progress
  expect(plan()).toMatchObject({ streak: 2, days: 3, tier: 'silver', points: 30, today: 0 })
  rows.push(logged(0), logged(0), logged(0), blank('workouts', { day: today, status: 'Completed' }))
  expect(plan()).toMatchObject({ streak: 3, days: 4, tier: 'silver', points: 60, today: 4 })
  expect(plan()).toMatchObject({ points: 60 })
  expect(dayPlan(rows, [], shift(today, 2), 0).progress).toMatchObject({
    streak: 0,
    tier: 'silver',
    points: 60,
  })
})

it('awards medals on saved active days and grows stronger with recent activity', () => {
  const today = '2027-01-01'
  for (const [days, tier] of [
    [0, 'cookie'],
    [2, 'cookie'],
    [3, 'silver'],
    [7, 'gold'],
    [21, 'diamond'],
  ] as const) {
    const rows = Array.from({ length: days }, (_, i) =>
      blank('workouts', { day: shift(today, -i), status: 'Completed' }),
    )
    const { progress } = dayPlan(rows, ['Fitness'], today, 0)
    expect(progress).toMatchObject({
      streak: days,
      points: 10 * days,
      tier,
      strength: Math.min(1, days / 10),
    })
    const afterBreak = dayPlan(rows, ['Fitness'], shift(today, 15), 0).progress
    expect(afterBreak).toMatchObject({ streak: 0, strength: 0, tier })
  }
})

it('uses the local completion day, even when a task is overdue or edited later', () => {
  const task = blank('tasks', { day: '2026-12-15', done: true, tags: 'work' })
  const today = '2027-01-01'
  const finished = recordCompletion(task, today)
  const changed = { ...finished, updated: '2027-01-02T18:00:00Z' }
  const plan = dayPlan([changed], ['Planner'], today, 0)
  expect(plan.week[6].tasks).toBe(1)
  expect(plan.progress.points).toBe(10)
  const undone = recordCompletion({ ...changed, done: false }, today)
  expect(undone.tags).toBe('work')
  expect(dayPlan([undone], ['Planner'], today, 0).progress.days).toBe(0)
  expect(
    dayPlan(
      [{ ...task, updated: '2026-12-31T20:00:00Z' }],
      ['Planner'],
      today,
      0,
      '00:00',
      'Asia/Kolkata',
    ).progress.today,
  ).toBe(1)
})
it('preserves a legacy completion date when a later edit changes the modification time', () => {
  const old = blank('tasks', { title: 'A', done: true, updated: '2026-12-28T19:00Z' })
  const today = '2027-01-01'
  const edited = recordCompletion(
    { ...old, title: 'B', updated: '2027-01-01T09:00Z' },
    today,
    old,
    'Asia/Kolkata',
  )
  const plan = dayPlan([edited], ['Planner'], today, 0)
  expect(plan.progress.today).toBe(0)
  expect(plan.week[3].tasks).toBe(1)
})
