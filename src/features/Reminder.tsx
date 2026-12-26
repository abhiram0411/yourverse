import { useEffect, useState } from 'react'
import { mark } from '../organize'
import { useNotice } from './WorkoutClock'
import { preferences, schedules } from '../preferences'
import type { Context } from '../workspace'
import type { Entry } from '../model'

export function Reminder({ ctx, due }: { ctx: Context; due: Entry[] }) {
  const { profile, today, time } = ctx
  const options = preferences(profile)
  const meals = profile.hidden?.includes('Nutrition')
    ? []
    : schedules.slice(0, 4).filter((k) => options[k] === time)
  const [update, setUpdate] = useState(false)
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return
    let live = true
    const registration = navigator.serviceWorker.getRegistration()
    let worker: ServiceWorker | undefined
    function check() {
      if (live && worker?.state === 'installed') setUpdate(true)
    }
    function watch(reg: ServiceWorkerRegistration) {
      worker?.removeEventListener('statechange', check)
      worker = reg.installing || undefined
      worker?.addEventListener('statechange', check)
      if (reg.waiting) setUpdate(true)
    }
    const found = () =>
      void registration.then((reg) => {
        if (live && reg) watch(reg)
      })
    void registration
      .then((reg) => {
        if (live && reg) {
          watch(reg)
          reg.addEventListener('updatefound', found)
        }
      })
      .catch(() => {})
    return () => {
      live = false
      worker?.removeEventListener('statechange', check)
      void registration.then((reg) => reg?.removeEventListener('updatefound', found)).catch(() => {})
    }
  }, [])
  const enabled = !!profile.reminders && options.alerts === 'yes'
  const scheduled = due.filter((r) => r.day === today || r.snooze || mark(r, 'remindAt'))
  const key =
    scheduled
      .map((r) => [r.id, r.day, r.clock, r.snooze, mark(r, 'remindAt')].join('/'))
      .sort()
      .join(',') +
    meals.join(',') +
    (meals.length ? today + time : '')
  const [dismissed, dismiss] = useState('')
  const shown = !!profile.reminders && !!key && key !== dismissed
  useNotice(enabled && shown, 'yourverse-due', 'You have a reminder in your workspace.', false, key)
  useNotice(enabled && update, 'yourverse-update', 'An app update is ready.')
  if (!shown && !update) return null
  const meal = meals[0]
  return (
    <>
      {update && (
        <div className="between reminder-banner" role="status">
          YourVerse has an update. Save your work, then close all tabs and reopen the app.
          <button onClick={() => setUpdate(false)}>Dismiss update</button>
        </div>
      )}
      {shown && (
        <div className="between reminder-banner" role="status">
          <span>
            {meals.join(', ')}
            {meals.length > 0 && scheduled.length > 0 ? ' / ' : ''}
            {scheduled.length > 0 && scheduled.length + ' due · ' + scheduled[0].title}
          </span>
          <div className="row">
            {meal && (
              <button
                onClick={() =>
                  meal === 'Water'
                    ? ctx.add('drinks', { day: today })
                    : ctx.add('foods', {
                        day: today,
                        basis: 'Serving',
                        quantity: 1,
                        status: 'Consumed',
                        category: meal,
                      })
                }
              >
                Log {meal.toLowerCase()}
              </button>
            )}
            {!!scheduled.length && <button onClick={() => ctx.edit(scheduled[0])}>Open reminder</button>}
            <button
              onClick={() => {
                const first = scheduled[0]
                if (first && mark(first, 'remindAt')) {
                  void ctx.write([{ ...first, dismissed: true }])
                } else dismiss(key)
              }}
            >
              Dismiss reminder
            </button>
          </div>
        </div>
      )}
    </>
  )
}
