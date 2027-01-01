import { useState, useEffect, lazy, Suspense } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { pageLabel, pagePath, pages, type Page, type Appearance } from './contract'
import { reminders } from './preferences'
import { ActiveClock } from './features/WorkoutClock'
import { Reminder } from './features/Reminder'
import type { Tool } from './features/Tools'
import { changeTag, mark } from './organize'
import { dayPlan, recordCompletion } from './today'
import { layoutKey as keyForLayout, normalizeLayout, readLayout, type Layout } from './design/layout'
import { Home, Shell } from './design'
import * as api from './api'
import {
  blank,
  defaultProfile,
  mainKind,
  localTime,
  spending,
  nutrition,
  money,
  complete,
  matchesPurchase,
  modules,
  type Entry,
  type Session,
  type Kind,
} from './model'
import { Modal } from './modal'
const Editor = lazy(() => import('./features/Editor'))
const Module = lazy(() => import('./features/Module'))
const Actions = lazy(() => import('./features/Actions'))
export type Panel = {
  tool?: Tool
  type: 'tools' | 'edit' | 'purchase' | 'organize' | 'delete' | 'search' | 'erase'
  row: Entry
  source?: Entry
}
type Props = {
  session: Session
  look: Appearance
  preference: string
  setMotion: (v: string) => void
  logout: (password?: string) => Promise<void>
}
export interface Context extends Props {
  rows: Entry[]
  profile: Entry
  today: string
  time: string
  page: Page
  go: (page: Page) => void
  open: (panel: Panel) => void
  edit: (row: Entry, source?: Entry) => void
  add: (kind: Kind, params?: Partial<Entry>) => void
  write: (changes: Entry[], purchase?: { op: string; retry: boolean }) => Promise<boolean>
  close: () => void
  busy: boolean
  error: string
  toggle: (row: Entry) => void
}
export default function Workspace(props: Props) {
  const { session, look, logout } = props
  const rows = session.records || []
  const [initial] = useState(defaultProfile)
  const profile = rows.find((r) => r.kind === 'profiles') || initial
  // Only module IDs and switches belong in this device preference.
  const layoutKey = keyForLayout(api.device ? 'device' : api.local ? 'local' : 'hosted', profile.id)
  const [layout, setLayout] = useState(() => readLayout(layoutKey))
  const [layoutError, setLayoutError] = useState(false)
  function saveLayout(value: Layout) {
    const clean = normalizeLayout(value)
    setLayout(clean)
    try {
      localStorage.setItem(layoutKey, JSON.stringify(clean))
      setLayoutError(false)
    } catch {
      setLayoutError(true)
    }
  }
  const [now, tick] = useState(new Date())
  const [panel, show] = useState<Panel>()
  const [error, report] = useState('')
  const [busy, wait] = useState(false)
  const [offline, network] = useState(!navigator.onLine)
  const cache = useQueryClient()
  const path = useLocation().pathname.split('/')[2]?.toLowerCase()
  const enabled = pages.filter((p) => !profile.hidden?.includes(p))
  const destination = path === 'planner' ? 'tasks' : path === 'inbox' ? 'collections' : path
  // Hiding Supermemory in the menu must not orphan captures or their old bookmarks.
  const page =
    destination === 'collections'
      ? 'Collections'
      : enabled.find((p) => pagePath(p) === destination) || 'Home'
  const navigate = useNavigate()
  useEffect(() => {
    if (path === 'inbox') navigate('/app/' + pagePath(page), { replace: true })
  }, [navigate, path, page])
  const go = (p: Page) => {
    navigate('/app/' + pagePath(p))
    window.scrollTo(0, 0)
  }
  const { today, time } = localTime(profile.zone!, now)
  const close = () => {
    if (!busy) {
      show(undefined)
      report('')
    }
  }
  const open = (p: Panel) => {
    show(p)
    report('')
  }
  const edit = (row: Entry, source?: Entry) => open({ type: 'edit', row, source })
  const add = (kind: Kind, params: Partial<Entry> = {}) =>
    edit(
      blank(kind, {
        ...(kind === 'inventory' && page === 'Wardrobe' ? { garment: 'Top' } : {}),
        ...params,
      }),
    )
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 30000)
    const connect = () => network(!navigator.onLine)
    window.addEventListener('online', connect)
    window.addEventListener('offline', connect)
    return () => {
      clearInterval(id)
      window.removeEventListener('online', connect)
      window.removeEventListener('offline', connect)
    }
  }, [])
  useEffect(() => {
    document.title = pageLabel(page) + ' · YourVerse'
    return () => {
      document.title = 'YourVerse — Personal Tasks and Life Organizer'
    }
  }, [page])
  async function write(changes: Entry[], purchase?: { op: string; retry: boolean }) {
    if (busy) return false
    wait(true)
    report('')
    try {
      const discard = rows
        .filter(
          (r) =>
            r.photo &&
            changes.some((c) => r.id === c.id && r.kind === c.kind && (c.remove || c.photo !== r.photo)),
        )
        .map((r) => r.photo!)
      if (purchase?.retry) {
        // The first response can be lost after the atomic transaction commits.
        // Never apply a second purchase over another tab's updated wish.
        const latest = await api.read()
        if (latest.user?.id !== session.user?.id || !latest.records)
          throw Error('Refresh to verify your workspace.')
        const wish = latest.records.find((r) => r.kind === 'wishes' && r.id === changes[0].id)
        if (wish?.status === 'Purchased') {
          await cache.invalidateQueries({ queryKey: ['workspace'] })
          if (!matchesPurchase(latest.records, changes))
            throw Error(
              'This purchase was already recorded with different details. Close and review the linked records.',
            )
          show(undefined)
          return true
        }
        if (!wish || wish.rev !== changes[0].rev)
          throw Error('This wish changed. Refresh before recording a purchase.')
      }
      const saved = changes.map((row) =>
        row.kind === 'tasks'
          ? recordCompletion(
              row,
              today,
              rows.find((r) => r.kind === row.kind && r.id === row.id),
              profile.zone,
            )
          : row,
      )
      await api.save(saved, discard, purchase?.op)
      await cache.invalidateQueries({ queryKey: ['workspace'] })
      show(undefined)
      return true
    } catch (e) {
      report((e as Error).message)
      return false
    } finally {
      wait(false)
    }
  }
  const toggle = (r: Entry) =>
    void write(
      complete(r, rows, today).map((item) =>
        item.id === r.id ? item : changeTag(item, 'remindAt', ''),
      ),
    )
  const tasks = rows.filter((r) => r.kind === 'tasks' && r.day === today)
  const workouts = rows.filter(
    (r) => r.kind === 'workouts' && r.day === today && r.status === 'Completed',
  )
  const food = nutrition(rows, today)
  const { net, budget } = spending(rows, today.slice(0, 7), profile.currency!)
  const priority = layout.order.filter((p) => layout.pins.includes(p) && enabled.includes(p))
  const { next, week, agenda, progress } = dayPlan(
    rows,
    enabled.filter((p) => !layout.hidden.includes(p)),
    today,
    now.getTime(),
    time,
    profile.zone,
  )
  const older = layout.rediscover
    ? rows
        .filter(
          (r) =>
            ['shows', 'discoveries'].includes(r.kind) &&
            enabled.includes(modules[r.kind]) &&
            r.reason &&
            r.created &&
            Date.parse(r.created) <= now.getTime() - 7 * 86400000 &&
            !['Archived', 'Completed', 'Watched', 'Finished'].includes(r.status ?? ''),
        )
        .sort((a, b) => a.created!.localeCompare(b.created!))
    : []
  const memory = older[Math.floor(Date.parse(today) / 604800000) % Math.max(1, older.length)]
  const nav = {
    enabled: [
      'Home' as Page,
      ...priority,
      ...enabled.filter((p) => p !== 'Home' && !priority.includes(p)),
    ],
    name: profile.title === 'My workspace' ? '' : profile.title,
    go,
    capture: () => add('captures'),
    search: () => open({ type: 'search', row: profile }),
  }
  const ctx: Context = {
    ...props,
    rows,
    profile,
    page,
    today,
    time,
    go,
    open,
    edit,
    add,
    write,
    close,
    busy,
    error,
    toggle,
  }
  useEffect(() => {
    if (!navigator.serviceWorker || panel || busy || !profile.rev) return
    const openReminder = (event: MessageEvent) => {
      if (
        !event.source ||
        event.source !== navigator.serviceWorker.controller ||
        event.data?.type !== 'open-reminder'
      )
        return
      if (['/app', '/app/calendar', '/app/fitness'].includes(event.data.path)) navigate(event.data.path)
    }
    navigator.serviceWorker.addEventListener('message', openReminder)
    return () => navigator.serviceWorker.removeEventListener('message', openReminder)
  }, [panel, busy, profile.rev, navigate])
  const dueRows = reminders(rows, profile, today, time)
  const current = profile.rev ? panel : { type: 'edit' as const, row: profile }
  return (
    <Shell
      {...nav}
      {...look}
      page={page}
      logout={() => logout().catch((e) => report(e.message))}
      reminders={dueRows.length}
    >
      <Reminder ctx={ctx} due={dueRows} />
      {!profile.hidden?.includes('Fitness') &&
        rows
          .filter(
            (r) =>
              r.kind === 'workouts' &&
              r.status === 'Active' &&
              (mark(r, 'started') || mark(r, 'restUntil')),
          )
          .map((row) => <ActiveClock key={row.id} row={row} ctx={ctx} />)}
      {offline && !api.device && (
        <p role="status" className="error">
          Offline. Reconnect before saving.
        </p>
      )}
      {error && !current && (
        <div className="error between" role="alert">
          {error}
          <button onClick={close}>Dismiss</button>
        </div>
      )}
      <Suspense
        fallback={
          <div role="status" className="loading skeleton">
            <span>Opening…</span>
            <i />
            <i />
            <i />
          </div>
        }
      >
        {page === 'Home' ? (
          <Home
            {...nav}
            layout={layout}
            saveLayout={saveLayout}
            layoutError={layoutError}
            week={week}
            progress={progress}
            reduced={look.reduced || props.preference === 'subtle'}
            next={
              next && {
                title: next.title,
                action:
                  next.status === 'Active' ? 'Resume workout' : 'Open ' + pageLabel(modules[next.kind]),
                detail:
                  next.status === 'Active'
                    ? 'In progress'
                    : [
                        next.day! < today ? 'Overdue' : next.day === today ? 'Today' : 'Upcoming',
                        next.day,
                        next.clock?.slice(0, 5),
                      ]
                        .filter(Boolean)
                        .join(' · '),
                open: () => edit(next),
              }
            }
            revisit={memory && { title: memory.title, reason: memory.reason!, open: () => edit(memory) }}
            today={today}
            add={(p) => {
              if (p === 'Nutrition')
                return add('foods', { status: 'Consumed', day: today, basis: 'Serving', quantity: 1 })
              add(mainKind(p), p === 'Planner' ? { day: today } : {})
            }}
            tasks={tasks.map((r) => ({ ...r, done: !!r.done, time: r.clock?.slice(0, 5) || '' }))}
            complete={(id) => toggle(tasks.find((r) => r.id === id)!)}
            {...food}
            incomplete={!!food.unknown.size}
            workouts={workouts.length}
            sets={workouts.flatMap((r) => r.sets || []).filter((s) => s.actual).length}
            spent={money(net, profile.currency)}
            budget={budget ? money(budget, profile.currency) : ''}
            budgetRatio={budget ? Math.max(0, Math.min(net / budget, 1)) : 0}
            memories={rows
              .filter((r) => modules[r.kind] === 'Collections' && !mark(r, 'archive'))
              .sort((a, b) => (b.updated || '').localeCompare(a.updated || ''))
              .map((r) => ({ ...r, open: () => edit(r) }))}
            agenda={agenda.map((r) => ({
              ...r,
              open: () => edit(r),
              time: r.clock?.slice(0, 5) || 'All day',
            }))}
          />
        ) : (
          <Module key={page} ctx={ctx} />
        )}
        {current &&
          (current.type === 'edit' ? (
            <Editor key={current.row.id} ctx={ctx} panel={current} />
          ) : (
            <Actions panel={current} ctx={ctx} />
          ))}
      </Suspense>
    </Shell>
  )
}
export function PanelFrame({
  title,
  ctx,
  children,
}: {
  title: string
  ctx: Context
  children: React.ReactNode
}) {
  return (
    <Modal title={title} close={ctx.close}>
      {children}
      {ctx.error && (
        <p className="error" role="alert">
          {ctx.error}
        </p>
      )}
      {ctx.busy && <span role="status">Saving…</span>}
    </Modal>
  )
}
