import { Bell, BellRing } from 'lucide-react'
import { useState } from 'react'
import type { Context } from '../workspace'
import { Modal } from '../modal'
import type { Entry } from '../model'
import { changeTag, mark } from '../organize'

function localInput(ms: number) {
  const d = new Date(ms)
  return Number.isFinite(d.valueOf())
    ? new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
}
export function RemindButton({ row, ctx }: { row: Entry; ctx: Context }) {
  const [open, show] = useState(false)
  const [error, fail] = useState('')
  const stamp = Number(mark(row, 'remindAt'))
  if (!stamp && (row.done || ['Completed', 'Archived', 'Purchased'].includes(row.status || '')))
    return null
  async function save(ms: number) {
    const entry = changeTag(row, 'remindAt', ms ? String(ms) : '')
    if (entry.tags.length > 500) {
      fail('Shorten the tags before adding a reminder.')
      return
    }
    const changes: Entry[] = [{ ...entry, dismissed: false, snooze: undefined }]
    if (ms && !ctx.profile.reminders) changes.push({ ...ctx.profile, reminders: true })
    if (await ctx.write(changes)) show(false)
    else fail('Could not save. Check your connection and try again.')
  }
  return (
    <>
      <button
        className="icon-btn ghost"
        aria-label="Remind me"
        title={stamp ? new Date(stamp).toLocaleString() : 'Remind me'}
        onClick={() => {
          fail('')
          show(true)
        }}
      >
        {stamp && !row.dismissed ? <BellRing size={17} /> : <Bell size={17} />}
      </button>
      {open && (
        <Modal title="Remind me" close={() => show(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const value = String(new FormData(e.currentTarget).get('at'))
              const ms = Date.parse(value)
              if (!(ms > Date.now()) || localInput(ms) !== value) fail('Choose a future date and time.')
              else void save(ms)
            }}
          >
            <strong>{row.title}</strong>
            <label>
              Reminder time
              <input
                type="datetime-local"
                required
                name="at"
                defaultValue={localInput(stamp || Date.now() + 3600000)}
              />
            </label>
            <small>
              Device time · {Intl.DateTimeFormat().resolvedOptions().timeZone}. This replaces the default
              alert for this entry.
            </small>
            {!ctx.profile.reminders && <p>Saving turns on due reminders for this workspace.</p>}
            <small>Manage phone notifications in Settings → Reminders.</small>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button className="primary" disabled={ctx.busy}>
                Save reminder
              </button>
              {!!stamp && (
                <button type="button" disabled={ctx.busy} onClick={() => void save(0)}>
                  Remove reminder
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
