import { lazy, Suspense, useEffect, useState } from 'react'
import type { Context } from '../workspace'
import type { Entry } from '../model'
import { changeTag, mark } from '../organize'
import { duration, elapsed, stopTimer } from './activity'
import { logSet, showWorkoutNames, workoutStatus } from './workoutAlerts'
import { preferences } from '../preferences'

const ExerciseLink = lazy(() => import('./Routines').then(({ ExerciseLink }) => ({ default: ExerciseLink })))

// Mobile browsers normally require a service-worker notification. The visible
// workspace timer and deadline banner remain available if alerts are blocked.
export function useNotice(enabled: boolean, tag: string, body: string, silent = false, trigger = '') {
  useEffect(() => {
    if (!enabled || !body || !('Notification' in window) || Notification.permission !== 'granted') return
    let closed = false
    let notice: Notification | undefined
    const workout = tag.startsWith('yourverse-session-')
    const options = {
      body,
      tag,
      silent,
      icon: '/icon-192.png',
      requireInteraction: workout,
      data: {
        route:
          workout || tag === 'yourverse-rest' ? 'fitness' : tag === 'yourverse-update' ? '' : 'calendar',
      },
    }
    async function present() {
      try {
        const registration = navigator.serviceWorker
          ? await Promise.race([
              navigator.serviceWorker.ready,
              new Promise<undefined>((resolve) => setTimeout(resolve, 1800)),
            ])
          : undefined
        if (closed) return
        if (registration?.active) {
          if (!silent) {
            const recent = await registration.getNotifications({ tag })
            if (closed || recent.some((n) => 'timestamp' in n && Date.now() - Number(n.timestamp) < 15000)) return
          }
          await registration.showNotification('YourVerse', options)
          const notices = await registration.getNotifications({ tag })
          notice = notices.find((n) => n.body === body)
          if (closed) notice?.close()
        } else {
          notice = new Notification('YourVerse', options)
          notice.onclick = () => window.focus()
        }
      } catch {
        /* In-app feedback remains available. */
      }
    }
    void present()
    return () => {
      closed = true
      notice?.close()
    }
  }, [enabled, tag, body, silent, trigger])
}

type Props = { row: Entry; ctx: Context }
export function ActiveClock({ row, ctx }: Props) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const refresh = () => tick(Date.now())
    const id = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const { ms, deadline, remaining, done, message } = workoutStatus(
    row,
    now,
    showWorkoutNames(ctx.profile),
  )
  const enabled = !!ctx.profile.reminders && preferences(ctx.profile).alerts === 'yes'
  const running = !!mark(row, 'started')
  useNotice(enabled && (running || !!remaining), 'yourverse-session-' + row.id, message, true)
  useNotice(
    enabled && done,
    'yourverse-rest',
    'Rest complete. Time for your next set.',
    false,
    String(deadline),
  )
  if (!running && !remaining && !done) return null
  return (
    <aside className="session-clock between" aria-label="Workout in progress">
      <button className="ghost" onClick={() => ctx.edit(row)}>
        {row.title}
      </button>
      {running && <strong role="timer">{duration(ms)}</strong>}
      {remaining > 0 ? (
        <>
          <span>Rest · {remaining} s</span>
          <button disabled={ctx.busy} onClick={() => ctx.write([changeTag(row, 'restUntil', '')])}>
            End rest
          </button>
        </>
      ) : done ? (
        <span role="status">Rest complete · Start next set</span>
      ) : null}
      {running && (
        <button disabled={ctx.busy} onClick={() => ctx.write([stopTimer(row, Date.now())])}>
          Stop timer
        </button>
      )}
    </aside>
  )
}

export function SessionLog({ row, ctx }: Props) {
  const sets = row.sets || []
  return (
    <div className="stack">
      {!mark(row, 'started') && (
        <div className="row">
          <strong>{duration(elapsed(row, 0))}</strong>
          <button
            disabled={ctx.busy}
            onClick={() => ctx.write([changeTag(row, 'started', String(Date.now()))])}
          >
            {mark(row, 'elapsed') ? 'Resume timer' : 'Start timer'}
          </button>
        </div>
      )}
      {sets.map((set, i) => (
        <form
          className="set-log"
          key={[row.id, i, set.exercise, set.reps, set.weight, set.actual].join('/')}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const updated = {
              ...set,
              reps: Number(data.get('reps')),
              weight: Number(data.get('weight')),
              actual: true,
            }
            void ctx.write([logSet(row, i, updated, Date.now())])
          }}
        >
          <strong>
            {i + 1}.{' '}
            <Suspense fallback={set.exercise}>
              <ExerciseLink set={set} ctx={ctx} />
            </Suspense>
            {set.note && <small> · {set.note}</small>}
          </strong>
          <label>
            Reps
            <input
              name="reps"
              aria-label={'Set ' + (i + 1) + ' reps'}
              type="number"
              min="1"
              max="10000"
              required
              defaultValue={set.reps || ''}
            />
          </label>
          <label>
            {row.units}
            <input
              name="weight"
              aria-label={'Set ' + (i + 1) + ' weight'}
              type="number"
              min="0"
              step="0.01"
              max="5000"
              required
              defaultValue={set.weight}
            />
          </label>
          <button disabled={ctx.busy}>{set.actual ? 'Update set' : 'Log set'}</button>
        </form>
      ))}
    </div>
  )
}
