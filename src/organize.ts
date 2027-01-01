import type { Entry } from './model'

// Reserved, exportable tags keep optional organization in all three stores.
// Ordinary text and tags from earlier versions remain independently editable.
type Key =
  | 'locked'
  | 'rest'
  | 'skipped'
  | 'plan'
  | 'folder'
  | 'link'
  | 'archive'
  | 'imported'
  | 'stock'
  | 'cart'
  | 'muscle'
  | 'started'
  | 'restUntil'
  | 'remindAt'
  | 'elapsed'
  | 'completedOn'
const marker =
  /(?:^|\s)@vyra:(locked|rest|skipped|plan|folder|link|archive|imported|stock|cart|muscle|started|elapsed|completedOn|restUntil|remindAt)=([^\s]+)/g
export function mark(row: Entry, key: Key) {
  for (const [, name, value] of (row.tags || '').matchAll(marker)) {
    if (key === name) {
      try {
        return decodeURIComponent(value)
      } catch {
        return ''
      }
    }
  }
  return ''
}
export function noteFolders(rows: Entry[]) {
  const folders = new Set<string>()
  for (const row of rows) {
    if (row.kind !== 'notes') continue
    const folder = mark(row, 'folder')
    if (folder) folders.add(folder)
  }
  return [...folders]
}
export const plainTags = (row: Entry) => (row.tags || '').replace(marker, '')
export function changeTag(row: Entry, key: Key, value: string) {
  const tags = (row.tags || '').replace(marker, (part, name) => (name === key ? '' : part)).trim()
  return {
    ...row,
    tags: [tags, value && '@vyra:' + key + '=' + encodeURIComponent(value)].filter(Boolean).join(' '),
  }
}
export function editTags(row: Entry, text: string) {
  return text + ((row.tags || '').match(marker) || []).map((m) => ' ' + m.trim()).join('')
}
export const locked = (r: Entry) =>
  r.kind === 'workouts' && r.status === 'Planned' && !!mark(r, 'locked')
export const resting = (r: Entry) => r.kind === 'workouts' && r.status === 'Planned' && !!mark(r, 'rest')
export function performance(plan: Entry, rows: Entry[]) {
  if (rows.some((r) => resting(r) && r.day === plan.day)) return 'Rest'
  const log = rows.find(
    (r) =>
      r.kind === 'workouts' &&
      r.status === 'Completed' &&
      r.day === plan.day &&
      mark(r, 'plan') === plan.id,
  )
  if (!log) return mark(plan, 'skipped') ? 'Skipped' : 'Planned'
  const names = (r: Entry) =>
    [
      ...new Set(
        r.sets?.filter((s) => r === plan || s.actual).map((s) => s.exercise.trim().toLowerCase()),
      ),
    ]
      .sort()
      .join('\n')
  return names(plan) === names(log) ? 'Completed' : 'Modified'
}
export function agendaRows(rows: Entry[]) {
  return rows.filter(
    (r) =>
      r.kind !== 'workouts' ||
      r.status !== 'Planned' ||
      (!resting(r) && performance(r, rows) === 'Planned'),
  )
}
