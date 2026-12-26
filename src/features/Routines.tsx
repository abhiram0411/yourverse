import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, BookOpen, Dumbbell, Play, Plus, Search, Timer, X } from 'lucide-react'
import { Modal } from '../modal'
import { displayDate, rounded, type Entry, type SetLog } from '../model'
import { changeTag, mark } from '../organize'
import type { Context } from '../workspace'
import { muscles } from './activity'
import { ExerciseDemo, ExerciseThumb, MuscleMap } from './ExerciseDemo'
import { exercises, findExercise } from './exerciseMedia'
import {
  asSet,
  catalogue,
  groupSets,
  historyFor,
  movementFor,
  normalize,
  removeSet,
  summary,
  weeklyPerformance,
  type Group,
  type Movement,
  type Performance,
} from './routineData'
import './routines.css'

type Workout = { ctx: Context; row: Entry }
type Builder = Workout & { draft: Entry; patch: (change: Partial<Entry>) => void }
type Watch = (exercise: Movement) => void

const timer = (seconds: number) =>
  seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : 'Off'
const rests = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 300, 360, 480, 600]
const equipment = [
  'None',
  'Barbell',
  'Dumbbell',
  'Bench',
  'Cable',
  'Kettlebell',
  'Machine',
  'Band',
  'Other',
]
const bodyAreas = [
  ...new Set([...exercises.flatMap((ex) => [ex.muscle, ...ex.secondary]), 'Arms', 'Back', 'Legs']),
].sort()

function Options({ choices }: { choices: string[] }) {
  return choices.map((value) => <option key={value}>{value}</option>)
}

function Breakdown({ groups, compact = false }: { groups: Group[]; compact?: boolean }) {
  const { count, sets, minutes, areas } = summary(groups)
  const chart = (
    <div className="routine-bars">
      {areas.map(([area, total]) => (
        <div key={area}>
          <span>{area}</span>
          <i>
            <b style={{ width: (100 * total) / areas[0][1] + '%' }} />
          </i>
          <strong>{total}</strong>
        </div>
      ))}
      <small>Sets by muscle, including secondary muscles.</small>
    </div>
  )
  return (
    <section className="routine-overview" data-compact={compact} aria-label="Routine summary">
      <div>
        <h3>{compact ? 'Summary' : 'Routine summary'}</h3>
        <dl>
          <div>
            <dt>Exercises</dt>
            <dd>{count}</dd>
          </div>
          <div>
            <dt>Total sets</dt>
            <dd>{sets}</dd>
          </div>
          {!compact && (
            <div title="30 seconds per set plus scheduled rest between sets">
              <dt>Est. time</dt>
              <dd>~{minutes} min</dd>
            </div>
          )}
        </dl>
      </div>
      <MuscleMap muscles={areas.map(([area]) => area)} />
      {areas.length > 0 &&
        (compact ? (
          <details>
            <summary>Muscles trained · ~{minutes} min</summary>
            {chart}
            <small>Estimate uses 30 seconds per set plus rest between sets.</small>
          </details>
        ) : (
          chart
        ))}
    </section>
  )
}

function Statistics({ ctx, logs }: { ctx: Context; logs: Performance[] }) {
  const [weeks, period] = useState(12)
  const [metric, choose] = useState('Reps')
  const [selected, select] = useState('')
  const units = ctx.profile.units || 'kg'
  const data = weeklyPerformance(logs, ctx.today, weeks, metric, units)
  const peak = Math.max(1, ...data.map((d) => d.value || 0))
  const logged = data.filter((d) => d.value != null)
  const focus = data.find((d) => d.day === selected) || logged.at(-1)
  const format = (n: number | null) =>
    n === null
      ? 'No logged sets'
      : rounded(n) + ' ' + (['Volume', 'Top weight'].includes(metric) ? units : metric.toLowerCase())
  return (
    <div className="routine-stats">
      <div className="routine-filters">
        <select
          aria-label="Exercise period"
          value={weeks}
          onChange={(e) => {
            period(Number(e.target.value))
            select('')
          }}
        >
          {[4, 8, 12].map((n) => (
            <option key={n} value={n}>
              Last {n} weeks
            </option>
          ))}
        </select>
        <select aria-label="Exercise metric" value={metric} onChange={(e) => choose(e.target.value)}>
          <Options choices={['Reps', 'Sets', 'Top weight', 'Volume']} />
        </select>
      </div>
      {focus ? (
        <output>
          <strong>{format(focus.value)}</strong>
          <span>
            {displayDate(focus.day)} – {displayDate(focus.end)}
          </span>
        </output>
      ) : (
        <p className="muted">Complete a workout with this exercise to see your progress.</p>
      )}
      <div className="routine-chart" role="group" aria-label={'Weekly ' + metric}>
        {data.map(({ day, end, value }) => {
          const label = displayDate(day) + ' – ' + displayDate(end) + ' · ' + format(value)
          return (
            <button
              key={day}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={focus?.day === day}
              onClick={() => select(day)}
              onFocus={() => select(day)}
              onPointerEnter={() => select(day)}
            >
              <span style={{ height: value === null ? 2 : Math.max(5, (95 * value) / peak) }} />
            </button>
          )
        })}
      </div>
      <small>
        <span>{displayDate(data[0].day)}</span>
        <span>Today</span>
      </small>
    </div>
  )
}

const describeLog = (log: Performance) =>
  log.sets.map((s) => s.reps + ' × ' + s.weight + ' ' + log.units).join(', ')

function ExerciseDetails({ ctx, item }: { ctx: Context; item: Movement }) {
  const [tab, show] = useState('Statistics')
  const logs = historyFor(ctx.rows, item.name)
  const details = findExercise(item.name)
  return (
    <div className="routine-details">
      <div className="routine-intro">
        <div>
          <h3>{item.name}</h3>
          <p>
            Equipment <strong>{item.equipment || 'Unspecified'}</strong>
          </p>
          <p>
            Primary muscle <strong>{item.muscle || 'Unspecified'}</strong>
          </p>
          {!!details?.secondary.length && (
            <p>
              Also works <strong>{details.secondary.join(', ')}</strong>
            </p>
          )}
        </div>
        <ExerciseDemo name={item.name} />
      </div>
      <section className="routine-insights" aria-label="Exercise insight">
        <div className="routine-tabs">
          {['Statistics', 'History', 'How to'].map((name) => (
            <button key={name} type="button" aria-pressed={name === tab} onClick={() => show(name)}>
              {name}
            </button>
          ))}
        </div>
        {tab === 'Statistics' ? (
          <Statistics ctx={ctx} logs={logs} />
        ) : tab === 'History' ? (
          logs.length ? (
            logs.map((log) => (
              <div className="routine-history" key={log.id}>
                <strong>
                  {displayDate(log.day)} {log.day.slice(0, 4)}
                </strong>
                <p>{describeLog(log)}</p>
              </div>
            ))
          ) : (
            <p className="muted">No completed sets yet.</p>
          )
        ) : details ? (
          <ol>
            {details.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className="muted">Use the exercise note in your routine to keep your own cues.</p>
        )}
      </section>
    </div>
  )
}

type LibraryProps = {
  items: Movement[]
  watch: Watch
  selected?: string
  add?: Watch
  full?: boolean
}

function Library({ items, watch, selected, add, full }: LibraryProps) {
  const [query, search] = useState('')
  const [gear, filterGear] = useState('')
  const [target, filterTarget] = useState('')
  const [custom, create] = useState<Movement>()
  const matches = items.filter(
    (item) =>
      (!gear || item.equipment === gear) &&
      (!target || item.muscle === target) &&
      normalize(item.name).includes(normalize(query)),
  )
  const duplicate =
    custom &&
    (Boolean(findExercise(custom.name)) ||
      items.some((item) => normalize(item.name) === normalize(custom.name)))
  return (
    <section
      className="routine-library"
      aria-label="Exercise selection"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
      }}
    >
      <div className="between">
        <h3>Library</h3>
        {add && (
          <button
            type="button"
            className="ghost routine-new"
            aria-expanded={!!custom}
            onClick={() =>
              create(
                custom
                  ? undefined
                  : { name: query.trim(), muscle: target || 'Chest', equipment: gear || 'None' },
              )
            }
          >
            <Plus size={16} />
            Custom exercise
          </button>
        )}
      </div>
      {custom && add ? (
        <div className="routine-new-form">
          <label>
            Exercise name
            <input
              value={custom.name}
              maxLength={100}
              placeholder="My exercise"
              onChange={(e) => create({ ...custom, name: e.target.value })}
            />
          </label>
          <label>
            Equipment
            <select
              value={custom.equipment}
              onChange={(e) => create({ ...custom, equipment: e.target.value })}
            >
              <Options choices={equipment} />
            </select>
          </label>
          <label>
            Primary muscle
            <select
              value={custom.muscle}
              onChange={(e) => create({ ...custom, muscle: e.target.value })}
            >
              <Options choices={bodyAreas} />
            </select>
          </label>
          <small className="muted">
            {duplicate
              ? 'This exercise is already in your library.'
              : 'Save a routine to use this exercise again.'}
          </small>
          <button
            type="button"
            className="primary"
            disabled={!!full || !custom.name.trim() || duplicate}
            onClick={() => {
              add({ ...custom, name: custom.name.trim() })
              create(undefined)
              search('')
            }}
          >
            Add to routine
          </button>
        </div>
      ) : (
        <>
          <div className="routine-filters">
            <select aria-label="All equipment" value={gear} onChange={(e) => filterGear(e.target.value)}>
              <option value="">All equipment</option>
              <Options
                choices={[...new Set(items.map((item) => item.equipment).filter(Boolean))].sort()}
              />
            </select>
            <select
              aria-label="All muscles"
              value={target}
              onChange={(e) => filterTarget(e.target.value)}
            >
              <option value="">All muscles</option>
              <Options choices={[...new Set(items.map((item) => item.muscle).filter(Boolean))].sort()} />
            </select>
          </div>
          <label className="routine-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search exercises"
              value={query}
              maxLength={100}
              placeholder="Search exercises"
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="routine-catalogue">
            {!matches.length && <p className="muted">No matches. Try another name or filter.</p>}
            {matches.map((item) => (
              <div key={item.name} data-selected={selected === item.name}>
                {add && (
                  <button
                    className="routine-plus"
                    type="button"
                    aria-label={'Add ' + item.name}
                    onClick={() => add(item)}
                    disabled={full}
                  >
                    <Plus size={19} />
                  </button>
                )}
                <button
                  type="button"
                  className="routine-choice"
                  onClick={() => watch(item)}
                >
                  <span className="routine-action-label">{findExercise(item.name) ? 'Watch' : 'View'}</span>
                  <ExerciseThumb name={item.name} />
                  <span>
                    {item.name}
                    <small>{item.muscle || 'Custom exercise'}</small>
                  </span>
                  {findExercise(item.name) && <Play size={15} aria-hidden="true" />}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function Viewer({
  ctx,
  item,
  close,
  add,
}: {
  ctx: Context
  item: Movement
  close: () => void
  add?: Watch
}) {
  const [current, show] = useState(item)
  const items = useMemo(() => catalogue(ctx.rows), [ctx.rows])
  const panel = useRef<HTMLDivElement>(null)
  return (
    <Modal title="Exercise library" close={close}>
      <div ref={panel} className="routine-viewer">
        <ExerciseDetails key={current.name} ctx={ctx} item={current} />
        <Library
          items={items}
          selected={current.name}
          add={add}
          watch={(next) => {
            show(next)
            if (window.matchMedia('(max-width: 800px)').matches)
              panel.current?.scrollIntoView({ block: 'start' })
          }}
        />
      </div>
    </Modal>
  )
}

export function ExerciseLink({ ctx, set }: { ctx: Context; set: SetLog }) {
  const [open, show] = useState(false)
  return (
    <>
      <button type="button" className="ghost exercise-link" onClick={() => show(true)}>
        {set.exercise}
        {findExercise(set.exercise) && <Play size={14} aria-hidden="true" />}
      </button>
      {open && <Viewer ctx={ctx} item={movementFor(set)} close={() => show(false)} />}
    </>
  )
}

export function ExerciseLibrary({ ctx }: { ctx: Context }) {
  const [open, show] = useState(false)
  return (
    <>
      <button type="button" onClick={() => show(true)}>
        <BookOpen size={17} />
        Exercise library
      </button>
      {open && (
        <Viewer
          ctx={ctx}
          item={exercises[0]}
          close={() => show(false)}
          add={(item) => {
            show(false)
            ctx.add('workouts', { status: 'Template', sets: [asSet(item, false)] })
          }}
        />
      )}
    </>
  )
}

export function RoutineSummary({ row, ctx }: Workout) {
  const [item, show] = useState<Movement>()
  const groups = groupSets(row.sets || [])
  return (
    <div className="routine-saved">
      <div>
        {groups.map(({ start, sets }) => {
          const first = sets[0]
          const uniform = first.reps && sets.every((s) => s.reps === first.reps)
          return (
            <button
              key={start}
              className="routine-choice"
              type="button"
              onClick={() => show(movementFor(first))}
            >
              <ExerciseThumb name={first.exercise} />
              <span>
                {first.exercise}
                <small>
                  {sets.length === 1 ? '1 set' : sets.length + ' sets'}
                  {!!uniform && ' · ' + first.reps + ' reps'}
                  {first.rest ? ' · Rest ' + timer(first.rest) : ''}
                </small>
                {!uniform && sets.some((s) => s.reps > 0) && (
                  <small>{sets.map((s) => s.reps || '–').join(' / ')} reps</small>
                )}
                {first.note && <small>{first.note}</small>}
              </span>
              {findExercise(first.exercise) && <Play size={16} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <Breakdown groups={groups} />
      {item && <Viewer item={item} ctx={ctx} close={() => show(undefined)} />}
    </div>
  )
}

function SessionSettings({ draft, row, patch }: Builder) {
  const linked = !!mark(row, 'plan')
  const template = draft.status === 'Template'
  return (
    <div className="routine-settings">
      <label className="routine-title">
        {template ? 'Routine title' : 'Title'}
        <input
          required
          name="title"
          maxLength={200}
          value={draft.title}
          placeholder={template ? 'Workout routine title' : 'Name this workout'}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="routine-options">
        {!linked && row.status !== 'Planned' && (
          <label>
            Status
            <select value={draft.status} onChange={(e) => patch({ status: e.target.value })}>
              <option value="Template">Routine</option>
              <Options choices={['Active', 'Planned', 'Completed']} />
            </select>
          </label>
        )}
        <label>
          Muscle group
          <select
            value={mark(draft, 'muscle')}
            onChange={(e) => patch(changeTag(draft, 'muscle', e.target.value))}
          >
            <option value="">Choose focus</option>
            <Options choices={muscles} />
          </select>
        </label>
        <label>
          Weight units
          <select value={draft.units || 'kg'} onChange={(e) => patch({ units: e.target.value })}>
            <Options choices={['kg', 'lb']} />
          </select>
        </label>
        {!template && !linked && (
          <>
            <label>
              Date
              <input
                type="date"
                required
                value={draft.day ?? ''}
                onChange={(e) => patch({ day: e.target.value })}
              />
            </label>
            <label>
              Time
              <input
                type="time"
                value={draft.clock ?? ''}
                onChange={(e) => patch({ clock: e.target.value })}
              />
            </label>
          </>
        )}
      </div>
      {linked && draft.day && (
        <small>{displayDate(draft.day)} · Mark only the sets you performed. Use 0 for bodyweight.</small>
      )}
      {draft.status === 'Planned' && <small>Exercise names are enough. Set targets are optional.</small>}
    </div>
  )
}

type CardProps = Workout & {
  group: Group
  ordinal: number
  draft: Entry
  count: number
  watch: Watch
  replace: (values: SetLog[]) => void
  move: (target: number) => void
}

function ExerciseCard({ ctx, row, group, ordinal, count, draft, watch, replace, move }: CardProps) {
  const { sets, start } = group
  const first = sets[0]
  const name = first.exercise
  const number = ordinal + 1
  const session = draft.status === 'Active' || draft.status === 'Completed'
  const last = historyFor(ctx.rows, name, row.id)[0]
  const exercise = movementFor(first)
  const units = draft.units || 'kg'
  const update = (i: number, change: Partial<SetLog>) =>
    replace(sets.map((s, j) => (j === i ? { ...s, ...change } : s)))
  const rename = (next: string) => {
    const known = findExercise(next)
    replace(
      sets.map((s, i) => ({
        ...s,
        exercise: next,
        ...(known?.equipment === 'None' && !Number.isFinite(s.weight) && { weight: 0 }),
        ...(i === 0 && { muscle: known?.muscle, equipment: known?.equipment }),
      })),
    )
  }
  function addSet() {
    const previous = sets.at(-1)!
    replace([
      ...sets,
      {
        exercise: name,
        actual: session,
        reps: session ? 0 : previous.reps,
        weight: session ? (exercise.equipment === 'None' ? 0 : NaN) : previous.weight,
      },
    ])
  }
  return (
    <section className="routine-card" aria-label={'Exercise ' + number + ' sets'}>
      <div className="routine-toolbar">
        <div className="routine-name">
          {name.trim() ? (
            <button type="button" aria-label={'Preview ' + name} onClick={() => watch(exercise)}>
              <ExerciseThumb name={name} />
              {findExercise(name) && <Play size={15} />}
            </button>
          ) : (
            <ExerciseThumb name="" />
          )}
          <input
            aria-label={'Exercise ' + number}
            value={name}
            required
            maxLength={100}
            placeholder="Exercise name"
            onChange={(e) => rename(e.target.value)}
          />
        </div>
        <div className="routine-actions">
          <label>
            <Timer size={16} aria-hidden="true" />
            Rest
            <select
              aria-label={'Rest timer ' + number}
              value={first.rest || 0}
              onChange={(e) => update(0, { rest: Number(e.target.value) })}
            >
              {!rests.includes(first.rest || 0) && (
                <option value={first.rest}>{timer(first.rest!)}</option>
              )}
              {rests.map((s) => (
                <option key={s} value={s}>
                  {timer(s)}
                </option>
              ))}
            </select>
          </label>
          {count > 1 && (
            <>
              <button
                type="button"
                disabled={!ordinal}
                className="icon-btn"
                aria-label={'Move exercise ' + number + ' up'}
                onClick={() => move(ordinal - 1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                disabled={number === count}
                className="icon-btn"
                aria-label={'Move exercise ' + number + ' down'}
                onClick={() => move(ordinal + 1)}
              >
                <ArrowDown size={16} />
              </button>
            </>
          )}
        </div>
      </div>
      <input
        className="routine-note"
        aria-label={'Exercise note ' + number}
        value={first.note || ''}
        placeholder="Add a note for this exercise"
        maxLength={180}
        onChange={(e) => update(0, { note: e.target.value || undefined })}
      />
      <div className="routine-set-grid" data-session={session}>
        <div aria-hidden="true">
          <span>Set</span>
          <span>{units.toUpperCase()}</span>
          <span>Reps</span>
          {session && <span>Done</span>}
        </div>
        {sets.map((s, i) => {
          const n = start + i + 1
          const required = session && s.actual
          return (
            <div key={n}>
              <strong>{i + 1}</strong>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={5000}
                step="0.01"
                aria-label={'Weight (' + units + ') ' + n}
                required={required}
                value={Number.isFinite(s.weight) ? s.weight : ''}
                placeholder={exercise.equipment === 'None' ? '0' : '–'}
                onChange={(e) => update(i, { weight: e.target.valueAsNumber })}
              />
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                step={1}
                aria-label={'Reps ' + n}
                value={s.reps || ''}
                required={required}
                placeholder="–"
                onChange={(e) => update(i, { reps: Number(e.target.value) })}
              />
              {session && (
                <label>
                  <input
                    type="checkbox"
                    aria-label={'Performed set ' + n}
                    checked={s.actual}
                    onChange={(e) => update(i, { actual: e.target.checked })}
                  />
                </label>
              )}
              <button
                type="button"
                className="icon-btn"
                aria-label={'Remove set ' + n}
                onClick={() => replace(removeSet(group, i))}
              >
                <X size={16} />
              </button>
            </div>
          )
        })}
      </div>
      {last && <small className="muted">Previous · {describeLog(last)}</small>}
      <button
        className="routine-add"
        type="button"
        disabled={!name.trim() || (draft.sets?.length || 0) >= 100}
        onClick={addSet}
      >
        <Plus size={17} />
        Add set
      </button>
    </section>
  )
}

export function RoutineBuilder(props: Builder) {
  const { draft, ctx, row, patch } = props
  const [preview, show] = useState<Movement>()
  const sets = draft.sets || []
  const groups = groupSets(sets)
  const items = useMemo(() => catalogue(ctx.rows), [ctx.rows])
  const layout = useRef<HTMLDivElement>(null)
  const full = sets.length >= 100
  const last = sets.at(-1)
  const unstarted =
    last && !last.exercise && !last.reps && !Number.isFinite(last.weight) && !last.note && !last.rest

  function add(item: Movement) {
    if (full) return
    const next = asSet(item, draft.status === 'Active' || draft.status === 'Completed')
    // Keep an explicit boundary when a manual exercise is blank or repeats the previous name.
    if (!item.name) next.rest = 0
    patch({ sets: [...(unstarted && item.name ? sets.slice(0, -1) : sets), next] })
    show(undefined)
    // Take narrow screens back to the new exercise after choosing from the library.
    requestAnimationFrame(() => {
      const cards = layout.current?.querySelectorAll<HTMLElement>('.routine-card')
      const card = cards?.item(cards.length - 1)
      if (!item.name) card?.querySelector<HTMLInputElement>('.routine-name input')?.focus()
      else if (window.matchMedia('(max-width: 800px)').matches)
        card?.scrollIntoView({ block: 'nearest' })
    })
  }
  function move(from: number, to: number) {
    const next = groups.slice()
    next.splice(to, 0, ...next.splice(from, 1))
    patch({ sets: next.flatMap((g) => g.sets) })
  }
  return (
    <div className="routine-layout wide" ref={layout}>
      <div className="routine-work">
        <SessionSettings {...props} />
        {groups.length === 0 && (
          <div className="routine-blank">
            <Dumbbell size={40} strokeWidth={1.35} />
            <h3>No exercises yet</h3>
            <p>Choose an exercise from your library or add your own.</p>
          </div>
        )}
        {groups.map((group, i) => (
          <ExerciseCard
            key={group.start}
            ctx={ctx}
            row={row}
            draft={draft}
            group={group}
            ordinal={i}
            count={groups.length}
            watch={show}
            move={(to) => move(i, to)}
            replace={(replacement) =>
              patch({
                sets: [
                  ...sets.slice(0, group.start),
                  ...replacement,
                  ...sets.slice(group.start + group.sets.length),
                ],
              })
            }
          />
        ))}
        {full ? (
          <p role="status">This session has reached the 100-set limit.</p>
        ) : (
          <div className="routine-append">
            <button type="button" onClick={() => add({ name: '', equipment: '', muscle: '' })}>
              <Plus size={16} />
              Add exercise
            </button>
            <button
              type="button"
              className="routine-find"
              onClick={() =>
                layout.current?.querySelector<HTMLInputElement>('.routine-library input')?.focus()
              }
            >
              <Search size={16} />
              Library
            </button>
          </div>
        )}
      </div>
      <div className="routine-side">
        <Breakdown groups={groups} compact />
        <Library items={items} watch={show} add={add} full={full} />
      </div>
      {preview && <Viewer ctx={ctx} item={preview} close={() => show(undefined)} />}
    </div>
  )
}
