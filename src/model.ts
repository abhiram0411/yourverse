import type { Page } from './contract'
export const labels = {
  tasks: 'task',
  events: 'event',
  notes: 'note',
  checklists: 'checklist',
  workouts: 'workout',
  foods: 'food',
  drinks: 'drink',
  wishes: 'wish',
  transactions: 'expense',
  budgets: 'budget',
  inventory: 'item',
  outfits: 'outfit',
  shows: 'title',
  discoveries: 'discovery',
  captures: 'capture',
  profiles: 'profile',
} as const
export type Kind = keyof typeof labels
export const modules: Record<Kind, Page> = {
  tasks: 'Planner',
  events: 'Calendar',
  notes: 'Notes',
  checklists: 'Planner',
  workouts: 'Fitness',
  foods: 'Nutrition',
  drinks: 'Nutrition',
  wishes: 'Shopping',
  transactions: 'Finance',
  budgets: 'Finance',
  inventory: 'Wardrobe',
  outfits: 'Wardrobe',
  shows: 'Entertainment',
  discoveries: 'Collections',
  captures: 'Collections',
  profiles: 'Settings',
}
export const mainKind = (page: Page) =>
  page === 'Wardrobe'
    ? 'inventory'
    : ((Object.keys(modules) as Kind[]).find((k) => modules[k] === page) ?? 'captures')
export type SetLog = {
  exercise: string
  reps: number
  weight: number
  actual: boolean
  // Exercise-level details live on the first set in each group in the existing JSON column.
  rest?: number
  note?: string
  muscle?: string
  equipment?: string
}
export type Check = { text: string; done: boolean; item?: string }
export interface Entry {
  kind: Kind
  id: string
  rev: number
  title: string
  updated?: string
  created?: string
  remove?: boolean
  notes?: string
  tags?: string
  reason?: string
  url?: string
  photo?: string
  ocr?: string
  day?: string
  clock?: string
  ends?: string
  dismissed?: boolean
  snooze?: string
  status?: string
  category?: string
  location?: string
  priority?: string
  repeat?: string
  parent?: string
  done?: boolean
  pinned?: boolean
  items?: Check[]
  template?: string
  sets?: SetLog[]
  units?: string
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fibre?: number
  basis?: string
  quantity?: number
  dose?: string
  price?: number
  variant?: string
  amount?: number
  wish?: string
  currency?: string
  threshold?: number
  unit?: string
  garment?: string
  color?: string
  occasion?: string
  season?: string
  pieces?: string[]
  year?: number
  zone?: string
  hidden?: Page[]
  reminders?: boolean
}
export type Session = {
  user: { id: string; email: string } | null
  signedInAt?: number
  records?: Entry[]
  media?: { hash: string; bytes: number }[]
}
export const blank = (kind: Kind, props: Partial<Entry> = {}): Entry => ({
  kind,
  id: crypto.randomUUID(),
  rev: 0,
  title: '',
  ...props,
})
export const defaultProfile = () =>
  blank('profiles', {
    title: 'My workspace',
    units: 'kg',
    currency: 'INR',
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    hidden: [],
    reminders: true,
  })
export function localTime(zone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (k: string) => parts.find((p) => p.type === k)?.value
  return {
    today: get('year') + '-' + get('month') + '-' + get('day'),
    time: get('hour') + ':' + get('minute'),
  }
}
export const displayDate = (date: string) =>
  new Date(date + 'T12:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
export function shift(day: string, days: number, months = 0) {
  const date = new Date(day + 'T12:00Z')
  if (months) {
    const n = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + months)
    date.setUTCDate(
      Math.min(n, new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()),
    )
  }
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
export function complete(row: Entry, rows: Entry[], today: string) {
  const changes = [{ ...row, done: !row.done }]
  if (!row.done && row.repeat && row.repeat !== 'Never' && !rows.some((r) => r.parent === row.id)) {
    const next = shift(
      row.day || today,
      row.repeat === 'Daily' ? 1 : row.repeat === 'Weekly' ? 7 : 0,
      row.repeat === 'Monthly' ? 1 : 0,
    )
    changes.push({
      ...row,
      id: crypto.randomUUID(),
      rev: 0,
      day: next,
      done: false,
      parent: row.id,
      dismissed: false,
      snooze: undefined,
    })
  }
  return changes
}
export const money = (minor: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(minor / 100)
export function parseMoney(input: string) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input)) throw Error('Use an amount with at most two decimal places.')
  const [whole, cents = ''] = input.split('.')
  return Number(whole) * 100 + Number(cents.padEnd(2, '0'))
}
export function spending(rows: Entry[], month: string, currency: string) {
  const entries = rows.filter((r) => r.day?.startsWith(month) && r.currency === currency)
  const total = (status: string) =>
    entries.reduce(
      (n, r) => n + (r.kind === 'transactions' && r.status === status ? r.amount || 0 : 0),
      0,
    )
  return {
    net: total('Expense') - total('Refund'),
    income: total('Income'),
    budget: entries.find((r) => r.kind === 'budgets')?.amount || 0,
  }
}
export const nutrients = ['calories', 'protein', 'carbs', 'fat', 'fibre'] as const
export function nutrition(rows: Entry[], day: string) {
  const meals = rows.filter((r) => r.kind === 'foods' && r.day === day && r.status === 'Consumed')
  const water = rows.reduce(
    (sum, r) =>
      sum + (r.kind === 'drinks' && r.day === day && r.category === 'Water' ? r.quantity || 0 : 0),
    0,
  )
  const totals = {} as Record<(typeof nutrients)[number], number>
  const unknown = new Set<string>()
  for (const field of nutrients) {
    totals[field] = meals.reduce((sum, r) => {
      if (r[field] == null) unknown.add(field)
      return sum + ((r[field] ?? 0) * (r.quantity ?? 1)) / (r.basis === '100 g' ? 100 : 1)
    }, 0)
  }
  return { ...totals, water, unknown }
}
export const rounded = (n: number) => Math.round(n * 10) / 10
export function cleanUrl(text: string) {
  if (!text.trim()) return undefined
  let u: URL
  try {
    u = new URL(text.trim())
  } catch {
    throw Error('Enter a valid HTTPS link.')
  }
  if (u.protocol !== 'https:' || u.password || u.username || u.port)
    throw Error('Use HTTPS without credentials or custom ports.')
  for (const k of [...u.searchParams.keys()])
    if (/^utm_|^(gclid|fbclid)$/i.test(k)) u.searchParams.delete(k)
  u.searchParams.sort()
  return u.href
}
export function suggest(text: string): Kind {
  if (/\b(movie|series|anime|watch|film|netflix|trailer)\b/i.test(text)) return 'shows'
  if (/\b(buy|shop|amazon|flipkart|product|price|wishlist)\b/i.test(text)) return 'wishes'
  if (/\b(visit|cafe|restaurant|place)\b|https:\/\//i.test(text)) return 'discoveries'
  if (/\b(remind|call|finish|todo|submit|pay)\b/i.test(text)) return 'tasks'
  if (/\b(meeting|appointment|exam)\b/i.test(text)) return 'events'
  return 'notes'
}
export const available = (r: Entry) =>
  r.kind === 'inventory' && r.garment && r.status === 'Available' && Number(r.quantity) > 0
export function matches(rows: Entry[], occasion: string, season: string, personalize = false) {
  // A local content-based recommender. Learn garment/colour associations
  // only from this profile's explicitly saved combinations.
  const examples = new Map<string, number>()
  const inventory = new Map(rows.filter((r) => r.kind === 'inventory').map((r) => [r.id, r]))
  const signature = (items: Entry[]) =>
    items
      .filter((item) => item.garment !== 'Footwear')
      .map((item) => [item.garment, item.color?.trim().toLowerCase() || item.id].join('/'))
      .sort()
      .join('|')
  if (personalize)
    for (const r of rows) {
      if (r.kind !== 'outfits' || !r.pieces) continue
      const items = r.pieces.flatMap((id) => inventory.get(id) ?? [])
      if (items.length !== r.pieces.length) continue
      const key = signature(items)
      examples.set(key, (examples.get(key) || 0) + 1)
    }
  const owned = rows.filter((r) => available(r) && (!season || !r.season || r.season === season))
  const include = (k: string) => owned.filter((r) => r.garment === k)
  const rank = (r: Entry) =>
    (occasion && r.occasion?.toLowerCase().includes(occasion.toLowerCase()) ? 4 : 0) +
    (season && r.season === season ? 2 : 0)
  const bases = include('One-piece')
    .map((r) => [r])
    .concat(include('Top').flatMap((r) => include('Bottom').map((b) => [r, b])))
  const shoe = include('Footwear').sort((a, b) => rank(b) - rank(a))[0]
  return bases
    .map((group) => {
      const pieces = shoe ? [...group, shoe] : group
      const colors = pieces.map((r) => r.color?.toLowerCase()).filter(Boolean)
      const harmony =
        colors.some((c) => /black|white|grey|gray|navy|beige/.test(c!)) ||
        new Set(colors).size < colors.length
      const similarity = examples.size ? examples.get(signature(group)) || 0 : 0
      const score =
        pieces.reduce((n, r) => n + rank(r), 0) + (harmony ? 1 : 0) + Math.min(3, similarity * 2)
      return {
        pieces,
        score,
        reason: [
          similarity ? 'Matches a combination you saved' : '',
          harmony ? 'Neutral or coordinated tones' : 'Available pieces',
          occasion && pieces.some((r) => r.occasion?.toLowerCase().includes(occasion.toLowerCase()))
            ? 'matches ' + occasion
            : '',
          season && pieces.some((r) => r.season === season) ? season : '',
        ]
          .filter(Boolean)
          .join(' · '),
      }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
}
export const scheduled = (r: Entry) =>
  !(r.kind === 'inventory' && !r.garment) &&
  !!r.day &&
  r.kind !== 'budgets' &&
  r.kind !== 'transactions' &&
  r.kind !== 'drinks' &&
  r.status !== 'Consumed' &&
  r.status !== 'Template'
export const due = (r: Entry, today: string, time: string) =>
  scheduled(r) &&
  !r.done &&
  !r.dismissed &&
  !['Completed', 'Purchased', 'Archived'].includes(r.status || '') &&
  (!r.snooze || Date.parse(r.snooze) <= Date.now()) &&
  (r.day! < today || (r.day === today && (r.clock || '').slice(0, 5) <= time))

// Compare both sides. A retry with no linked rows must not accept a
// previously committed expense or item that the user has since unchecked.
export function matchesPurchase(records: Entry[], changes: Entry[]) {
  const [wish, ...expected] = changes
  const linked = records.filter((r) => r.wish === wish.id)
  return (
    linked.length === expected.length &&
    expected.every((line) =>
      linked.some(
        (r) =>
          r.kind === line.kind &&
          r.id === line.id &&
          r.status === line.status &&
          r.amount === line.amount &&
          r.quantity === line.quantity &&
          (r.garment ?? '') === (line.garment ?? '') &&
          r.currency === line.currency &&
          r.day === line.day,
      ),
    )
  )
}
