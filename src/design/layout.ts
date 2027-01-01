import type { Page } from '../contract'

const slots: Page[] = ['Planner', 'Calendar', 'Fitness', 'Nutrition', 'Finance', 'Collections']
export type Layout = { order: Page[]; hidden: Page[]; pins: Page[]; rediscover: boolean }

export function normalizeLayout(raw: unknown): Layout {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Partial<Layout>
  const pick = (v: unknown): Page[] =>
    Array.isArray(v)
      ? [...new Set(v.map((p) => (p === 'Inbox' ? 'Collections' : p)).filter((p) => slots.includes(p)))]
      : []
  const saved = pick(data.order)
  const order = [...saved, ...slots.filter((p) => !saved.includes(p))]
  const hidden = pick(data.hidden)
  const pins = pick(data.pins).filter((p) => !hidden.includes(p))
  return { order, pins, hidden, rediscover: data.rediscover === true }
}

export function readLayout(key: string) {
  try {
    return normalizeLayout(JSON.parse(localStorage.getItem(key) ?? '{}'))
  } catch {
    return normalizeLayout(null)
  }
}

export function layoutKey(edition: 'device' | 'local' | 'hosted', profile: string) {
  return 'vyra-layout-' + edition + '-' + profile
}
