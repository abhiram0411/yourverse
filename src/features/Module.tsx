import { photoQuery } from '../design/photo'
import { Feedback } from './Feedback'
import { pageLabel } from '../contract'
import { MealSearch, ExpenseBar, Trends } from './Insights'
import { Cart, MemoryTools, memoryType } from './LibraryTools'
import { ExerciseLibrary, ExerciseLink, RoutineSummary } from './Routines'
import { Progress, SavedTime } from './Progress'
import { RemindButton } from './RemindButton'
import { SessionLog } from './WorkoutClock'
import { duration, elapsed } from './activity'
import './organizer.css'
import { changeTag, mark, noteFolders, plainTags, resting, locked, performance } from '../organize'
import { reminders } from '../preferences'
import { ToolButton, Goals, Wishlist } from './Tools'
import { Week, PlanActions } from './Week'
import { NoteText } from './Writing'
import { WardrobeStage } from '../design/WardrobeStage'
import { RestTimer, CategoryTotals } from './SessionTools'
import { Inspector } from '../design/Inspector'
import { MonthAgenda, ProgressRing } from '../design/Diary'
import { icons } from '../design/Primitives'
import { useEffect, useRef, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Check, Ellipsis, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Context } from '../workspace'
import { PhotoStack, ThemeSwitch } from '../design'
import { image, download, device, local } from '../api'
import {
  blank,
  labels,
  mainKind,
  modules,
  money,
  matches,
  nutrition,
  nutrients,
  spending,
  scheduled,
  rounded,
  shift,
  cleanUrl,
  type Entry,
} from '../model'
import { searchText } from './search'
const descriptions = {
  Planner: '',
  Calendar: 'Tasks, appointments, workouts and reminders in one schedule.',
  Notes: 'Write, pin and find your ideas.',
  Fitness: 'Plan your training week and record each set.',
  Nutrition: 'Keep a daily diary and reuse foods or meals from your labels.',
  Wardrobe: 'Photograph a garment, mix pieces and save outfits.',
  Shopping: 'Save a link and remember why you wanted it.',
  Finance: 'Track income and spending against your monthly budget.',
  Entertainment: 'Keep the next thing you want to watch close by.',
  Collections: 'Find movies, screenshots, chats, links and notes in one place.',
  Settings: 'Manage your profile, appearance and private data.',
  Home: '',
}
function Photos({ rows }: { rows: Entry[] }) {
  const withPhoto = rows.filter((r) => r.photo)
  const results = useQueries({
    queries: withPhoto.map(photoQuery),
  })
  const photos = results.flatMap((q, i) => (q.data ? [{ src: q.data, title: withPhoto[i].title }] : []))
  if (photos.length && rows.some((row) => row.garment)) {
    return (
      <div className="garment-photos">
        {photos.map(({ src, title }, i) => (
          <img key={i} src={src} alt={title} />
        ))}
      </div>
    )
  }
  return photos.length ? (
    <PhotoStack photos={photos} />
  ) : results.some((q) => q.isError) ? (
    <small>Photo unavailable</small>
  ) : null
}
function Settings({ ctx }: { ctx: Context }) {
  const { session, profile, rows, open } = ctx
  const [msg, tell] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [exporting, setExporting] = useState(false)
  const activeExport = useRef<AbortController | null>(null)
  useEffect(() => () => activeExport.current?.abort(), [])
  async function backup() {
    if (activeExport.current) return
    const controller = new AbortController()
    activeExport.current = controller
    setExporting(true)
    tell('Preparing your export…')
    try {
      // Uploads reserve storage before the file exists. Only saved entries define attachments.
      const hashes = new Set(rows.flatMap((row) => (row.photo ? [row.photo] : [])))
      const photos: Record<string, string> = {}
      for (const hash of hashes) {
        photos[hash] = await image(hash, controller.signal)
        if (controller.signal.aborted) return
      }
      download(
        'yourverse-' + ctx.today + '.json',
        JSON.stringify({ version: 1, records: rows, photos }, null, 2),
      )
      tell('Export ready. Keep this file private.')
    } catch {
      if (!controller.signal.aborted)
        tell('Export failed. Check your saved photos and connection, then retry.')
    } finally {
      activeExport.current = null
      if (!controller.signal.aborted) setExporting(false)
    }
  }
  return (
    <div className="grid">
      <section className="card stack identity">
        <small className="mode-name">
          {device ? 'Browser only' : local ? 'Development' : 'Private beta'}
        </small>
        <h2>{profile.title}</h2>
        <p>{session.user?.email}</p>
        <p className="muted">
          {profile.zone} · {profile.currency} · {profile.units}
        </p>
        <button onClick={() => ctx.edit(profile)}>Edit profile</button>
        <ToolButton ctx={ctx} name="Reminders" />
      </section>
      <section className="card stack">
        <h2>Appearance</h2>
        <div className="between">
          {ctx.look.dark ? 'Dark' : 'Light'} theme <ThemeSwitch {...ctx.look} />
        </div>
        <label>
          Motion style
          <select
            aria-label="Motion style"
            value={ctx.preference}
            onChange={(e) => ctx.setMotion(e.target.value)}
          >
            <option value="cinematic">Cinematic</option>
            <option value="balanced">Balanced</option>
            <option value="subtle">Subtle</option>
            <option value="reduced">Reduced</option>
          </select>
        </label>
        <small>
          {ctx.look.reduced && ctx.preference !== 'reduced'
            ? 'Your system has reduced motion. Your choice will resume when that setting is off.'
            : 'Saved on this device. System motion preferences take priority.'}
        </small>
      </section>
      <section className="card stack">
        <h2>Data & privacy</h2>
        <p>
          {rows.length} / 500 entries ·{' '}
          {rounded((session.media || []).reduce((n, r) => n + r.bytes, 0) / 1048576)} / 10 MiB photos
        </p>
        <div className="storage-chart" role="group" aria-label="Settings trends">
          <progress max="500" value={rows.length} aria-label="Entries used" />
          <progress
            max={10 * 1048576}
            value={(session.media || []).reduce((n, r) => n + r.bytes, 0)}
            aria-label="Photo storage used"
          />
        </div>
        <small>
          {device
            ? 'Saved only in this browser. Export before clearing site data.'
            : local
              ? 'Development account on this cloud machine. Use test data only.'
              : 'Private Supabase workspace.'}{' '}
          Text recognition runs on your device.
        </small>
        <button onClick={backup} disabled={exporting}>
          Export data
        </button>
        {msg && <p role="status">{msg}</p>}
        <button className="danger" onClick={() => open({ type: 'erase', row: profile })}>
          {device ? 'Clear browser data' : 'Delete account'}
        </button>
      </section>
      <Feedback displayName={profile.title.trim() || 'My workspace'} />
      <div className="phone-signout">
        <button
          disabled={ctx.busy}
          onClick={() => ctx.logout().catch((error) => setLogoutError(error.message))}
        >
          {device ? 'Close workspace' : 'Sign out'}
        </button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>
    </div>
  )
}
function Calendar({ ctx, day, select }: { ctx: Context; day: string; select: (d: string) => void }) {
  const { rows, profile, today, time, write } = ctx
  const visible = rows.filter((r) => r.kind === 'captures' || !profile.hidden?.includes(modules[r.kind]))
  const dueRows = reminders(visible, profile, today, time)
  return (
    <>
      {profile.reminders && !!dueRows.length && (
        <details className="due-list">
          <summary>Due now ({dueRows.length})</summary>
          {dueRows.map((r) => (
            <div className="between" key={r.id}>
              <button
                className="ghost"
                onClick={() => (r.day && scheduled(r) ? select(r.day) : ctx.edit(r))}
              >
                {r.title}
                {r.day && ' · ' + r.day}
              </button>
              <div className="row">
                <button
                  onClick={() => write([{ ...r, snooze: new Date(Date.now() + 3600000).toISOString() }])}
                >
                  Snooze 1h
                </button>
                <button onClick={() => write([{ ...r, dismissed: true }])}>Dismiss</button>
              </div>
            </div>
          ))}
        </details>
      )}
      <MonthAgenda
        day={day}
        select={select}
        today={today}
        rows={visible}
        time={ctx.time}
        edit={ctx.edit}
        create={(date, clock) => ctx.add('events', { day: date, clock })}
      />
    </>
  )
}
function Wardrobe({ ctx }: { ctx: Context }) {
  const [occasion, set] = useState(''),
    [season, pick] = useState('')
  const [ignored, reject] = useState<string[]>([])
  const [random, shuffle] = useState('')
  const [personalize, learn] = useState(false)
  const combos = matches(ctx.rows, occasion, season, personalize)
    .map((c) => ({ ...c, id: c.pieces.map((p) => p.id).join() }))
    .filter((c) => !ignored.includes(c.id))
  const chosen = combos.find((c) => c.id === random) || combos[0]
  const others = combos.filter((c) => c !== chosen)
  const owned = ctx.rows.some((r) => r.kind === 'inventory' && r.garment)
  return (
    <section className="stack outfit-studio">
      <div className="between">
        <div>
          <h2>Outfit studio</h2>
          <small>Suggested on this device from available clothes, colours, occasion and season.</small>
        </div>
        <div className="row">
          <ToolButton ctx={ctx} name="My sizes" />
          <button disabled={!owned} onClick={() => ctx.add('outfits', { pieces: [] })}>
            Build outfit
          </button>
          {others.length > 0 && (
            <button onClick={() => shuffle(others[Math.floor(Math.random() * others.length)].id)}>
              Random outfit
            </button>
          )}
          {ignored.length > 0 && <button onClick={() => reject([])}>Reset suggestions</button>}
        </div>
      </div>
      <div className="row">
        <label>
          Occasion
          <input value={occasion} onChange={(e) => set(e.target.value)} placeholder="Work, casual…" />
        </label>
        <label>
          Season
          <select value={season} onChange={(e) => pick(e.target.value)}>
            {['', 'Summer', 'Winter', 'Spring', 'Autumn', 'Monsoon'].map((s) => (
              <option key={s} value={s}>
                {s || 'Any'}
              </option>
            ))}
          </select>
        </label>
      </div>
      {ctx.rows.some((r) => r.kind === 'outfits') && (
        <label className="check">
          <input
            type="checkbox"
            checked={personalize}
            onChange={(e) => {
              learn(e.target.checked)
              shuffle('')
            }}
          />
          Prefer combinations similar to my saved outfits
        </label>
      )}
      {chosen ? (
        <div className="suggestion" key={chosen.id}>
          <WardrobeStage ctx={ctx} pieces={chosen.pieces} reason={chosen.reason} season={season} />
          <button className="ghost" onClick={() => reject([...ignored, chosen.id])}>
            Dismiss suggestion
          </button>
        </div>
      ) : (
        <p className="muted">
          {ignored.length
            ? 'No more matches. Reset suggestions or change your filters.'
            : 'Add a top and bottom or a one-piece for your first suggestion.'}
        </p>
      )}
    </section>
  )
}
function Summary({ ctx, day, select }: { ctx: Context; day: string; select: (d: string) => void }) {
  const { rows, page, profile } = ctx
  const month = day.slice(0, 7),
    currency = profile.currency!
  const { net, income, budget } = spending(rows, month, currency)
  const food = nutrition(rows, day)
  const values =
    page === 'Finance'
      ? [
          ['Net spending', money(net, currency)],
          ['Income', money(income, currency)],
          ['Budget left', budget ? money(budget - net, currency) : 'Not set'],
        ]
      : [
          ...nutrients.map((k) => [
            k,
            rounded(food[k]) +
              (k === 'calories' ? ' kcal' : ' g') +
              (food.unknown.has(k) ? ' + unknown' : ''),
          ]),
          ['water', food.water + ' ml'],
        ]
  return (
    <div className="card stack">
      <div className="between">
        <h2>{page === 'Finance' ? 'Monthly overview · ' + currency : 'Daily intake'}</h2>
        {page === 'Finance' ? (
          <input
            type="month"
            aria-label="Month"
            value={month}
            onChange={(e) => e.target.value && select(e.target.value + '-01')}
          />
        ) : (
          <input
            type="date"
            aria-label="Diary day"
            value={day}
            onChange={(e) => e.target.value && select(e.target.value)}
          />
        )}
      </div>
      <div className="stat-grid">
        {values.map(([k, v]) => (
          <div key={k}>
            <small className="muted">{k}</small>
            <p>{v}</p>
          </div>
        ))}
      </div>
      {page === 'Finance' && <CategoryTotals rows={rows} month={month} currency={currency} />}
      {page === 'Nutrition' && (
        <div className="row">
          <button onClick={() => ctx.add('drinks', { day, category: 'Water', quantity: 250 })}>
            Log 250 ml water
          </button>
          <small className="muted">Adjust the amount before saving.</small>
        </div>
      )}
      {page === 'Nutrition' && <Goals ctx={ctx} day={day} />}
      {page === 'Finance' && budget > 0 && (
        <ProgressRing
          label={'Budget spent · ' + currency}
          value={Math.max(0, net) / 100}
          max={budget / 100}
        />
      )}
    </div>
  )
}
function TaskRow({ row, ctx }: { row: Entry; ctx: Context }) {
  const [expanded, show] = useState(false)
  const due = row.day === ctx.today ? 'Today' : row.day
  return (
    <article className="task-row">
      <button
        className="icon-btn ghost"
        aria-pressed={!!row.done}
        aria-label={row.done ? 'Reopen task' : 'Complete task'}
        disabled={ctx.busy}
        onClick={() => ctx.toggle(row)}
      >
        {row.done ? <Check /> : <span className="circle" />}
      </button>
      <button className="ghost task-name" aria-label={'Edit ' + row.title} onClick={() => ctx.edit(row)}>
        <span className={row.done ? 'done' : ''}>{row.title}</span>
        {(due || row.priority === 'High') && (
          <small className="muted">
            {[due, row.clock?.slice(0, 5), row.priority === 'High' && 'High priority']
              .filter(Boolean)
              .join(' · ')}
          </small>
        )}
      </button>
      <button
        className="icon-btn ghost"
        aria-label={'Options for ' + row.title}
        aria-expanded={expanded}
        onClick={() => show(!expanded)}
      >
        <Ellipsis size={20} />
      </button>
      {expanded && (
        <div className="task-actions">
          {row.notes && <p className="note-text">{row.notes}</p>}
          <div className="row">
            <RemindButton ctx={ctx} row={row} />
            {!row.done && (
              <button
                onClick={() =>
                  ctx.write([
                    {
                      ...row,
                      day: shift(row.day && row.day > ctx.today ? row.day : ctx.today, 1),
                      dismissed: false,
                      snooze: undefined,
                    },
                  ])
                }
              >
                Postpone 1 day
              </button>
            )}
            <button
              className="icon-btn ghost"
              aria-label={'Delete ' + row.title}
              onClick={() => ctx.open({ type: 'delete', row })}
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

function Card({ r, ctx, day }: { r: Entry; ctx: Context; day: string }) {
  const { rows, edit, write, open, today, toggle } = ctx
  const { kind } = r
  const [showDetail, inspect] = useState(false)
  const canOpen =
    !!r.photo || ['shows', 'captures', 'inventory', 'discoveries', 'wishes', 'notes'].includes(kind)
  const { data: photo, isError: photoError } = useQuery({
    ...photoQuery(r),
    enabled: showDetail && !!r.photo,
  })
  const [checking, check] = useState<number>()
  async function toggleCheck(index: number) {
    if (ctx.busy) return
    check(index)
    try {
      await write([{ ...r, items: r.items?.map((s, j) => (j === index ? { ...s, done: !s.done } : s)) }])
    } finally {
      check(undefined)
    }
  }
  const pieces = r.pieces
    ?.map((id) => rows.find((x) => x.id === id && x.kind === 'inventory')!)
    .filter(Boolean)
  const link = (() => {
    try {
      const url = cleanUrl(r.url || '')
      return url && kind === 'shows' ? new URL(r.url!).href : url
    } catch {
      return undefined
    }
  })()
  const reuse = (changes: Partial<Entry>) => edit({ ...r, ...changes, id: crypto.randomUUID(), rev: 0 })
  const sets = r.sets || []
  const plan = kind === 'workouts' && r.status === 'Planned'
  const related = rows.find((x) => x.kind !== 'profiles' && x.id === mark(r, 'link'))
  const editable = !locked(r) && !resting(r)
  return (
    <article
      className="card stack entry"
      data-kind={kind}
      data-active={kind === 'workouts' && r.status === 'Active'}
    >
      {showDetail && (
        <Inspector photoError={photoError} entry={r} photo={photo} close={() => inspect(false)} />
      )}
      {ctx.page === 'Collections' && <small className="memory-type">{memoryType(r)}</small>}
      <div className="between">
        <div className="row">
          {kind === 'tasks' && (
            <button
              className="icon-btn"
              aria-pressed={!!r.done}
              aria-label={r.done ? 'Reopen task' : 'Complete task'}
              onClick={() => toggle(r)}
            >
              {r.done ? <Check /> : <span className="circle" />}
            </button>
          )}
          <h2 className={r.done ? 'done' : ''}>
            {canOpen ? (
              <button
                className="open-detail"
                aria-label={'Open ' + r.title}
                data-origin={r.id}
                onClick={() => inspect(true)}
              >
                {r.title}
                <span aria-hidden="true" />
              </button>
            ) : (
              r.title
            )}
          </h2>
        </div>
        <div className="row">
          {r.pinned && <span className="pill">Pinned</span>}
          {r.status && (
            <span className="pill">
              {plan ? performance(r, rows) : r.status === 'Template' ? 'Routine' : r.status}
            </span>
          )}
          {locked(r) && <span className="pill">Locked</span>}
          {r.priority && r.priority !== 'Normal' && <span className="pill">{r.priority}</span>}
          {editable && (
            <>
              <RemindButton ctx={ctx} row={r} />{' '}
              <button className="icon-btn ghost" aria-label={'Edit ' + r.title} onClick={() => edit(r)}>
                <Pencil size={17} />
              </button>
              <button
                className="icon-btn ghost"
                aria-label={'Delete ' + r.title}
                onClick={() => open({ type: 'delete', row: r })}
              >
                <Trash2 size={17} />
              </button>
            </>
          )}
        </div>
      </div>
      {(['captures', 'wishes', 'discoveries'].includes(kind) || r.garment) && (
        <SavedTime row={r} zone={ctx.profile.zone} />
      )}
      {(r.photo || pieces) && <Photos rows={pieces || [r]} />}
      {pieces && <p>{pieces.map((p) => p.title).join(' · ')}</p>}
      {r.reason && <p className="reason">{r.reason}</p>}
      {r.notes &&
        (kind === 'notes' ? <NoteText text={r.notes} /> : <p className="note-text">{r.notes}</p>)}
      {related && (
        <button className="ghost" onClick={() => edit(related)}>
          Linked {labels[related.kind]} / {related.title}
        </button>
      )}
      {kind === 'wishes' && (
        <small className="muted">
          {mark(r, 'imported') || 'Manual entry'}
          {mark(r, 'stock') ? ' / ' + mark(r, 'stock') : ' / Availability unknown'}
          {r.price == null ? ' / Price unknown' : ''}
        </small>
      )}
      {link && (
        <a href={link} target="_blank" rel="noreferrer noopener">
          <ExternalLink size={14} />{' '}
          {kind === 'wishes'
            ? 'Open Product'
            : kind === 'shows'
              ? 'Open source'
              : new URL(link).hostname}
        </a>
      )}
      <div className="row muted small">
        {[
          r.day,
          r.clock?.slice(0, 5),
          r.category,
          r.year,
          r.variant,
          r.location,
          r.garment,
          r.color,
          plainTags(r),
          mark(r, 'folder'),
          kind === 'wishes' && link ? new URL(link).hostname : '',
          r.dose,
          r.repeat !== 'Never' ? r.repeat : '',
          r.wish ? 'Linked purchase' : '',
        ]
          .filter(Boolean)
          .join(' · ')}
        {r.amount != null && <strong>{money(r.amount, r.currency)}</strong>}
        {r.price != null && <span>Target {money(r.price, r.currency)}</span>}
        {r.quantity != null && (
          <span>
            {r.quantity}{' '}
            {r.unit ||
              (kind === 'drinks'
                ? 'ml'
                : r.basis === '100 g'
                  ? 'g'
                  : r.quantity === 1
                    ? 'serving'
                    : 'servings')}
          </span>
        )}
        {kind === 'workouts' && mark(r, 'muscle') && <span className="pill">{mark(r, 'muscle')}</span>}
        {kind === 'workouts' && r.status === 'Completed' && mark(r, 'elapsed') && (
          <span>Duration · {duration(elapsed(r, 0))}</span>
        )}
      </div>
      {kind === 'workouts' && r.status === 'Active' && (
        <>
          <SessionLog ctx={ctx} row={r} />
          <RestTimer row={r} ctx={ctx} />
        </>
      )}
      {kind === 'workouts' && r.status === 'Template' && <RoutineSummary ctx={ctx} row={r} />}
      {!!sets.length && r.status !== 'Template' && (
        <div className="stack">
          {!plan && (
            <ProgressRing
              label="Sets logged"
              value={sets.filter((s) => s.actual).length}
              max={sets.length}
            />
          )}
          {r.status !== 'Active' &&
            sets.map((s, i) => (
              <p key={i}>
                <ExerciseLink set={s} ctx={ctx} />{' '}
                {plan && !s.reps ? (
                  ''
                ) : (
                  <>
                    · {s.reps} × {s.weight} {r.units} · {s.actual ? 'Logged' : 'Planned'}
                  </>
                )}
              </p>
            ))}
          {!plan && (
            <small>
              Logged volume · {rounded(sets.reduce((n, s) => n + (s.actual ? s.reps * s.weight : 0), 0))}{' '}
              {r.units}
            </small>
          )}
        </div>
      )}
      {r.items?.map((i, n) =>
        r.template ? (
          <label className="check" key={n}>
            <input
              type="checkbox"
              checked={checking === n ? !i.done : i.done}
              disabled={ctx.busy}
              onChange={() => toggleCheck(n)}
            />
            {i.text}
          </label>
        ) : (
          <p key={n}>{i.text}</p>
        ),
      )}
      <div className="row actions">
        {kind === 'checklists' && !r.template && (
          <button
            onClick={() =>
              write([
                blank('checklists', {
                  title: r.title,
                  template: r.id,
                  items: r.items?.map((i) => ({ ...i, done: false })),
                  day: today,
                }),
              ])
            }
          >
            Start checklist
          </button>
        )}
        {kind === 'tasks' && !r.done && (
          <button
            onClick={() =>
              write([
                {
                  ...r,
                  day: shift(r.day && r.day > today ? r.day : today, 1),
                  dismissed: false,
                  snooze: undefined,
                },
              ])
            }
          >
            Postpone 1 day
          </button>
        )}
        {kind === 'notes' && (
          <button onClick={() => write([{ ...r, pinned: !r.pinned }])}>
            {r.pinned ? 'Unpin' : 'Pin'}
          </button>
        )}
        {kind === 'captures' && (
          <>
            <button onClick={() => open({ type: 'organize', row: r })}>Organize</button>
            <button onClick={() => write([changeTag(r, 'archive', mark(r, 'archive') ? '' : 'yes')])}>
              {mark(r, 'archive') ? 'Restore' : 'Archive'}
            </button>
          </>
        )}
        {kind === 'wishes' && !['Purchased', 'Archived'].includes(r.status || '') && (
          <button
            disabled={ctx.busy}
            onClick={() => write([changeTag(r, 'cart', mark(r, 'cart') ? '' : 'yes')])}
          >
            {mark(r, 'cart') ? 'Remove from cart' : 'Add to cart'}
          </button>
        )}
        {kind === 'wishes' && r.status !== 'Purchased' && (
          <button onClick={() => open({ type: 'purchase', row: r })}>Purchase</button>
        )}
        {kind === 'foods' && r.status === 'Reusable' && (
          <button
            onClick={() => reuse({ status: 'Consumed', quantity: r.basis === '100 g' ? 100 : 1, day })}
          >
            Log meal
          </button>
        )}
        {kind === 'foods' && r.status === 'Planned' && (
          <button onClick={() => write([{ ...r, status: 'Consumed' }])}>Mark consumed</button>
        )}
        {kind === 'workouts' &&
          r.status === 'Template' &&
          (rows.some((w) => resting(w) && w.day === today) ? (
            <small>Undo today’s rest day to start this routine.</small>
          ) : (
            <button
              className="primary"
              disabled={ctx.busy}
              onClick={() => {
                const next = blank('workouts', {
                  title: r.title,
                  status: 'Active',
                  day: today,
                  units: r.units,
                  sets: r.sets?.map((s) => ({ ...s, actual: false })),
                })
                void write([
                  changeTag(changeTag(next, 'muscle', mark(r, 'muscle')), 'started', String(Date.now())),
                ])
              }}
            >
              Start workout
            </button>
          ))}
        {plan && performance(r, rows) !== 'Rest' && <PlanActions ctx={ctx} plan={r} />}
        {kind === 'workouts' && r.status === 'Active' && (
          <button onClick={() => edit({ ...r, status: 'Completed' })}>Finish workout</button>
        )}
      </div>
    </article>
  )
}
export default function Module({ ctx }: { ctx: Context }) {
  const { page, rows, add, today } = ctx
  const kind = mainKind(page)
  const [day, select] = useState(today)
  const [query, filter] = useState('')
  const [limit, more] = useState(24)
  const [tab, pick] = useState('All')
  const [folder, chooseFolder] = useState('')
  const folders = noteFolders(rows).sort()
  const [rail, setRail] = useState(true)
  const shelf = ['Wardrobe', 'Shopping', 'Entertainment'].includes(page)
  const Symbol = icons[page]
  const memories =
    page === 'Collections'
      ? rows.filter(
          (r) =>
            ['captures', 'discoveries', 'shows', 'notes'].includes(r.kind) &&
            (modules[r.kind] === 'Collections' || !ctx.profile.hidden?.includes(modules[r.kind])) &&
            (r.kind === 'captures' || !mark(r, 'archive')),
        )
      : []
  const [task, setTask] = useState('')
  const tabs =
    page === 'Notes'
      ? ['All', 'Pinned', 'Recent']
      : page === 'Wardrobe'
        ? [
            'All',
            ...new Set(rows.filter((r) => r.kind === 'inventory' && r.garment).map((r) => r.garment!)),
            'Outfits',
          ]
        : page === 'Entertainment'
          ? ['All', 'Want to watch', 'Watching', 'Completed', 'Paused', 'Dropped']
          : page === 'Shopping'
            ? ['All', 'Cart', 'Purchased']
            : page === 'Planner'
              ? ['All', 'Selected day', 'Today', 'Upcoming', 'Completed', 'Checklists']
              : page === 'Fitness'
                ? [
                    'All',
                    'Selected day',
                    'Template',
                    'Planned',
                    'Active',
                    'Completed',
                    'Modified',
                    'Skipped',
                    'Rest',
                  ]
                : page === 'Nutrition'
                  ? ['All', 'Reusable', 'Planned', 'Consumed']
                  : page === 'Collections'
                    ? [
                        ...new Set([
                          'All',
                          ...memories.map(memoryType),
                          ...(memories.some((r) => mark(r, 'archive')) || tab === 'Archived'
                            ? ['Archived']
                            : []),
                        ]),
                      ]
                    : []
  const visible = (page === 'Collections' ? memories : rows)
    .filter((r) => {
      if (page === 'Collections') return true
      if (page === 'Calendar')
        return scheduled(r) && r.day === day && !ctx.profile.hidden?.includes(modules[r.kind])
      if (page === 'Fitness' && resting(r)) return tab === 'Rest'
      if (page === 'Notes' && folder && mark(r, 'folder') !== folder) return false
      if (page === 'Wardrobe') return r.kind === 'outfits' || (r.kind === 'inventory' && r.garment)
      if (modules[r.kind] !== page) return false
      if (page === 'Finance') return r.day?.startsWith(day.slice(0, 7))
      if (page === 'Nutrition' && r.status !== 'Reusable' && r.day !== day) return false
      return true
    })
    .filter((r) => {
      if (page === 'Fitness' && tab !== 'All' && tab !== 'Selected day') {
        if (tab === 'Rest') return resting(r)
        if (r.status === 'Planned') return tab !== 'Completed' && performance(r, rows) === tab
        return r.status === tab
      }
      if (page === 'Planner' && tab === 'Selected day') return r.day === day
      if (page === 'Collections') {
        if (tab === 'Archived') return !!mark(r, 'archive')
        return !mark(r, 'archive') && (tab === 'All' || tab === memoryType(r))
      }
      if (page === 'Shopping')
        return (
          tab === 'All' ||
          (tab === 'Cart'
            ? !!mark(r, 'cart') && !['Purchased', 'Archived'].includes(r.status || '')
            : r.status === 'Purchased')
        )
      return (
        tab === 'All' ||
        tab === 'Recent' ||
        tab === 'Archived' ||
        (tab === 'Selected day' && r.day === day) ||
        (tab === 'Pinned' && r.pinned) ||
        (page === 'Wardrobe' && (tab === r.garment || (tab === 'Outfits' && r.kind === 'outfits'))) ||
        (tab === 'Checklists'
          ? r.kind === 'checklists'
          : tab === 'Today'
            ? r.day === today
            : tab === 'Upcoming'
              ? !!r.day && r.day > today
              : page === 'Planner'
                ? r.done
                : r.status === tab || r.category === tab)
      )
    })
    .filter((r) => searchText(r).includes(query.toLowerCase()))
    .sort((a, b) =>
      page === 'Planner'
        ? Number(!!a.done) - Number(!!b.done)
        : page === 'Notes' || page === 'Collections'
          ? (tab === 'Recent' ? 0 : Number(!!b.pinned) - Number(!!a.pinned)) ||
            (b.updated || '').localeCompare(a.updated || '')
          : page === 'Fitness'
            ? Number(b.day === day) - Number(a.day === day) || (b.day || '').localeCompare(a.day || '')
            : page === 'Finance'
              ? (b.day ?? '').localeCompare(a.day ?? '')
              : page === 'Calendar'
                ? (a.clock || '').localeCompare(b.clock || '')
                : Number(!!b.pinned) - Number(!!a.pinned),
    )
  const week = (
    <Week
      ctx={ctx}
      day={day}
      select={(date) => {
        select(date)
        pick('Selected day')
      }}
    />
  )
  return (
    <div className="page" data-module={page}>
      <div className="page-head">
        <div>
          <h1>{pageLabel(page)}</h1>
          {descriptions[page] && <p>{descriptions[page]}</p>}
        </div>
        <div className="row">
          {page === 'Fitness' && (
            <>
              <button onClick={() => add('workouts', { status: 'Template', sets: [] })}>
                Create routine
              </button>
              <ExerciseLibrary ctx={ctx} />
            </>
          )}
          {['Calendar', 'Fitness'].includes(page) && <ToolButton ctx={ctx} name="Reminders" />}
          {page === 'Planner' && <button onClick={() => add('checklists')}>Add checklist</button>}
          {page === 'Nutrition' && (
            <button onClick={() => add('drinks', { day })}>Water or supplement</button>
          )}
          {page === 'Finance' && (
            <button
              onClick={() => add('budgets', { title: 'Monthly budget', day: day.slice(0, 7) + '-01' })}
            >
              Add budget
            </button>
          )}
          {page !== 'Settings' && page !== 'Planner' && (
            <button
              className="primary"
              onClick={() =>
                add(
                  kind,
                  page === 'Calendar' || page === 'Fitness'
                    ? { day }
                    : page === 'Notes' && folder
                      ? { tags: changeTag(blank('notes'), 'folder', folder).tags }
                      : {},
                )
              }
            >
              <Plus size={17} /> Add {page === 'Wardrobe' ? 'garment' : labels[kind]}
            </button>
          )}
        </div>
      </div>
      {page === 'Settings' ? (
        <Settings ctx={ctx} />
      ) : (
        <>
          {page === 'Planner' && (
            <form
              className="quick-task"
              onSubmit={async (e) => {
                e.preventDefault()
                const title = task.trim()
                if (!title) {
                  add('tasks', tab === 'Selected day' ? { day } : tab === 'Today' ? { day: today } : {})
                  return
                }
                if (
                  await ctx.write([
                    blank('tasks', {
                      title,
                      done: false,
                      priority: 'Normal',
                      repeat: 'Never',
                      day: tab === 'Selected day' ? day : tab === 'Today' ? today : undefined,
                    }),
                  ])
                ) {
                  setTask('')
                  if (tab !== 'Today' && tab !== 'Selected day') pick('All')
                  filter('')
                }
              }}
            >
              <input
                aria-label="New task"
                placeholder="What needs doing?"
                maxLength={200}
                value={task}
                onChange={(e) => setTask(e.target.value)}
                disabled={ctx.busy}
              />
              <button disabled={ctx.busy} className="primary">
                Add task
              </button>
            </form>
          )}
          {page === 'Planner' && (
            <div className="task-tools">
              <select aria-label="Show tasks" value={tab} onChange={(e) => pick(e.target.value)}>
                {tabs.map((name) => (
                  <option key={name} value={name}>
                    {name === 'All' ? 'All tasks' : name}
                  </option>
                ))}
              </select>
              <details className="task-week">
                <summary>Plan the week</summary>
                <input
                  type="search"
                  aria-label="Filter Tasks"
                  placeholder="Filter tasks…"
                  value={query}
                  onChange={(e) => filter(e.target.value)}
                />
                {week}
              </details>
            </div>
          )}
          {page === 'Fitness' && week}
          {page === 'Notes' && (
            <div className="folder-line row">
              <label>
                Folder
                <select value={folder} onChange={(e) => chooseFolder(e.target.value)}>
                  <option value="">All folders</option>
                  {folders.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <span>
                {visible.length} {visible.length === 1 ? 'note' : 'notes'}
              </span>
            </div>
          )}
          {page === 'Calendar' && <Calendar ctx={ctx} day={day} select={select} />}
          {page === 'Shopping' && (
            <>
              <Cart ctx={ctx} />
              <Wishlist ctx={ctx} />
            </>
          )}
          {page === 'Collections' && <MemoryTools ctx={ctx} />}
          {page === 'Finance' && <ExpenseBar ctx={ctx} day={day} />}
          {page === 'Nutrition' && <MealSearch ctx={ctx} day={day} />}
          {page === 'Fitness' &&
            tab === 'Planned' &&
            rows.some((r) => r.kind === 'workouts' && r.status === 'Active') && (
              <button onClick={() => pick('Active')}>View active workouts</button>
            )}
          {page === 'Wardrobe' && <Wardrobe ctx={ctx} />}
          {['Nutrition', 'Finance'].includes(page) && <Summary ctx={ctx} day={day} select={select} />}
          {!['Nutrition', 'Finance', 'Fitness', 'Planner'].includes(page) && (
            <Progress key={page} ctx={ctx} day={day} />
          )}
          {['Nutrition', 'Finance', 'Fitness'].includes(page) && (
            <Trends key={page} ctx={ctx} day={day} />
          )}
          {page !== 'Planner' && (
            <div className="between">
              {shelf && (
                <div className="tabs">
                  <button aria-pressed={rail} onClick={() => setRail(true)}>
                    Shelf
                  </button>
                  <button aria-pressed={!rail} onClick={() => setRail(false)}>
                    List
                  </button>
                </div>
              )}
              {!!tabs.length && (
                <div className="tabs">
                  {tabs.map((t) => (
                    <button key={t} aria-pressed={tab === t} onClick={() => pick(t)}>
                      {t === 'Template' ? 'Routines' : t}
                    </button>
                  ))}
                </div>
              )}
              <input
                className="filter"
                type="search"
                aria-label={'Filter ' + pageLabel(page)}
                placeholder={'Filter ' + pageLabel(page).toLowerCase() + '…'}
                value={query}
                onChange={(e) => filter(e.target.value)}
              />
            </div>
          )}
          {visible.length ? (
            <div
              className={
                shelf
                  ? rail
                    ? 'shelf'
                    : 'stack'
                  : ['Planner', 'Calendar', 'Fitness', 'Finance', 'Notes'].includes(page)
                    ? 'stack'
                    : 'grid'
              }
            >
              {visible
                .slice(0, limit)
                .map((r) =>
                  page === 'Planner' && r.kind === 'tasks' ? (
                    <TaskRow key={r.id} row={r} ctx={ctx} />
                  ) : (
                    <Card key={r.kind + r.id} r={r} ctx={ctx} day={day} />
                  ),
                )}
            </div>
          ) : (
            <div className="empty">
              <Symbol size={32} aria-hidden="true" />
              {query || tab !== 'All'
                ? 'No matching entries.'
                : page === 'Calendar'
                  ? 'Nothing scheduled for this day.'
                  : 'No entries yet. Add your first ' +
                    (page === 'Wardrobe' ? 'garment' : labels[kind]) +
                    '.'}
              {(query || tab !== 'All') && (
                <button
                  onClick={() => {
                    filter('')
                    pick('All')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
          {page === 'Planner' && <Progress ctx={ctx} day={today} />}
          {visible.length > limit && <button onClick={() => more(limit + 24)}>Show more</button>}
        </>
      )}
    </div>
  )
}
