import { PhonePush } from './PhonePush'
import { showWorkoutNames, setWorkoutNames } from './workoutAlerts'
import { useState } from 'react'
import { PanelFrame, type Context } from '../workspace'
import {
  currencies,
  preferences,
  schedules,
  sizes,
  targets,
  withPreferences,
  wishTotals,
} from '../preferences'
import { money, parseMoney, rounded, nutrition } from '../model'
import { ProgressRing } from '../design/Diary'

export const toolNames = [
  'Calculators',
  'Daily goals',
  'Wishlist budget',
  'My sizes',
  'Reminders',
] as const
export type Tool = (typeof toolNames)[number]
export function ToolButton({ ctx, name }: { ctx: Context; name: Tool }) {
  return (
    <button type="button" onClick={() => ctx.open({ type: 'tools', tool: name, row: ctx.profile })}>
      {name}
    </button>
  )
}
function Calculators() {
  const [height, setHeight] = useState(''),
    [weight, setWeight] = useState(''),
    [age, setAge] = useState(''),
    [offset, setOffset] = useState(''),
    [factor, setFactor] = useState('')
  const kg = Number(weight),
    cm = Number(height),
    years = Number(age)
  const valid = kg >= 20 && kg <= 500 && cm >= 80 && cm <= 250
  const bmi = valid ? rounded(kg / (cm / 100) ** 2) : 0
  const resting =
    valid && offset && Number.isInteger(years) && years >= 20 && years <= 78
      ? 10 * kg + 6.25 * cm - 5 * years + Number(offset)
      : 0
  const daily =
    resting > 0 && Number(factor) >= 1 && Number(factor) <= 2.5
      ? Math.round(resting * Number(factor))
      : 0
  const input = (
    label: string,
    value: string,
    set: (s: string) => void,
    min: number,
    max: number,
    step: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
  return (
    <div className="stack calculator">
      <p>
        For adults 20 and older. Inputs stay in this window. These estimates are for general information
        only.
      </p>
      <div className="fields">
        {input('Height (cm)', height, setHeight, 80, 250, 0.1)}
        {input('Weight (kg)', weight, setWeight, 20, 500, 0.1)}
      </div>
      {height && weight && !valid && (
        <p role="alert">Check your units. Enter 80–250 cm and 20–500 kg.</p>
      )}
      <div className="calc-readout" aria-live="polite">
        <h3>
          {bmi
            ? 'BMI ' +
              bmi +
              ' / ' +
              (bmi < 18.5
                ? 'Underweight'
                : bmi < 25
                  ? 'Healthy weight'
                  : bmi < 30
                    ? 'Overweight'
                    : 'Obesity')
            : 'Body mass index'}
        </h3>
        <p>
          Weight in kg divided by height in metres squared.{' '}
          <a
            href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html"
            target="_blank"
            rel="noreferrer"
          >
            CDC categories
          </a>{' '}
          are a screening tool. BMI cannot diagnose a condition or assess overall health.
        </p>
        <h3>{valid ? 'Protein estimate / ' + rounded(kg * 0.83) + ' g per day' : 'Daily protein'}</h3>
        <p>
          The{' '}
          <a href="https://www.efsa.europa.eu/en/press/news/120209" target="_blank" rel="noreferrer">
            EFSA adult reference
          </a>{' '}
          is 0.83 g per kg per day. Individual needs vary.
        </p>
      </div>
      <h3>Daily energy estimate</h3>
      <div className="fields">
        {input('Age (20–78)', age, setAge, 20, 78, 1)}
        <label>
          Equation coefficient
          <select value={offset} onChange={(e) => setOffset(e.target.value)}>
            <option value="">Choose</option>
            <option value="5">Male (+5)</option>
            <option value="-161">Female (−161)</option>
          </select>
        </label>
        {input('Activity multiplier (1–2.5)', factor, setFactor, 1, 2.5, 0.01)}
        <div aria-live="polite">
          <strong>{daily ? daily + ' kcal per day' : 'Enter all inputs'}</strong>
          {resting > 0 && <p>{Math.round(resting)} kcal at rest</p>}
        </div>
      </div>
      <small>
        <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">
          Mifflin–St Jeor
        </a>{' '}
        estimates resting kcal as 10 × kg + 6.25 × cm − 5 × years + coefficient. Enter the ratio of daily
        to resting energy you want to model. A factor of 1.4 assumes 40% above rest. Review goals
        separately, especially if pregnant, lactating or managing a medical condition.
      </small>
    </div>
  )
}
export function Tools({
  ctx,
  tool,
  profile,
}: {
  ctx: Context
  tool: Tool
  profile: Context['profile']
}) {
  const current = preferences(profile)
  const [currency, choose] = useState(profile.currency!)
  const [error, fail] = useState('')
  const [permission, show] = useState('Notification' in window ? Notification.permission : 'unsupported')
  const [alerts, allow] = useState(current.alerts === 'yes' && permission === 'granted')
  const daily = tool === 'Daily goals',
    sizing = tool === 'My sizes',
    remind = tool === 'Reminders'
  function submit(form: HTMLFormElement) {
    try {
      const values = new FormData(form)
      const changes: Record<string, string> = {}
      if (daily || sizing) {
        for (const [name, value] of values) changes[name] = String(value)
      } else if (remind) {
        for (const label of schedules)
          changes[label] = values.has('off' + label) ? 'off' : String(values.get(label) || '')
        if (permission === 'granted') {
          changes.alerts = alerts ? 'yes' : ''
          if (!alerts || !values.has('exerciseNames')) setWorkoutNames(profile, false)
        }
      } else {
        const value = String(values.get('budget') || '')
        changes[currency] = value ? String(parseMoney(value)) : ''
      }
      const updated = withPreferences(profile, changes)
      if (remind) updated.reminders = values.has('enabled')
      void ctx.write([updated]).then((saved) => {
        if (saved && remind && alerts && values.has('exerciseNames')) {
          try {
            setWorkoutNames(profile, true)
          } catch {
            /* Default to generic messages if storage is blocked. */
          }
        }
      })
    } catch (err) {
      fail((err as Error).message)
    }
  }
  return (
    <PanelFrame title={tool} ctx={ctx}>
      {tool === 'Calculators' ? (
        <Calculators />
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            submit(e.currentTarget)
          }}
        >
          {daily ? (
            <>
              <p>Set your own targets. Clear a field to stop tracking that goal.</p>
              {Object.entries(targets).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    type="number"
                    name={k}
                    min={0.1}
                    max={100000}
                    step={0.1}
                    defaultValue={current[k]}
                  />
                </label>
              ))}
            </>
          ) : sizing ? (
            <>
              <p>
                Optional, private and editable. Clear a value to remove it. These measurements are
                included in your data export.
              </p>
              <div className="fields">
                {sizes.map((label) => (
                  <label key={label}>
                    {label}
                    <input
                      name={label}
                      maxLength={60}
                      type={label.endsWith('(cm)') ? 'number' : 'text'}
                      min={1}
                      step={0.1}
                      max={500}
                      defaultValue={current[label]}
                    />
                  </label>
                ))}
              </div>
            </>
          ) : remind ? (
            <>
              <label className="check">
                <input name="enabled" type="checkbox" defaultChecked={!!profile.reminders} />
                Due reminders
              </label>
              <small>
                Times use {profile.zone}. Clear a daily time to stop it. Scheduled items use their own
                time unless you set a different reminder here.
              </small>
              {schedules.map((name, i) => (
                <div key={name} className="between">
                  <label>
                    {name}
                    {i < 4 ? ' daily' : ' reminder'}
                    <input
                      type="time"
                      name={name}
                      defaultValue={current[name] === 'off' ? '' : current[name]}
                    />
                  </label>
                  {i >= 4 && (
                    <label className="check">
                      <input
                        type="checkbox"
                        name={'off' + name}
                        defaultChecked={current[name] === 'off'}
                      />
                      Mute {name.toLowerCase()}s
                    </label>
                  )}
                </div>
              ))}
              <p>
                {permission === 'unsupported'
                  ? 'Use a supported browser for phone alerts. On iPhone, add YourVerse to the Home Screen and open it there.'
                  : permission === 'denied'
                    ? 'Notifications are blocked. Reminders still appear here.'
                    : 'Get reminders and rest alerts. The workout timer refreshes while the app is running. Your phone can delay alerts when locked.'}
              </p>
              {permission === 'granted' ? (
                <>
                  <label className="check">
                    <input type="checkbox" checked={alerts} onChange={(e) => allow(e.target.checked)} />
                    Browser alerts while open
                  </label>
                  {alerts && (
                    <label className="check">
                      <input
                        name="exerciseNames"
                        type="checkbox"
                        defaultChecked={showWorkoutNames(profile)}
                      />
                      Show workout and exercise names on this device
                    </label>
                  )}
                  {alerts && <small>Names can be visible on the lock screen.</small>}
                  <PhonePush userId={ctx.session.user?.id} />
                </>
              ) : (
                permission === 'default' && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const p = await Notification.requestPermission()
                        show(p)
                        allow(p === 'granted')
                      } catch {
                        show('unsupported')
                      }
                    }}
                  >
                    Allow browser notifications
                  </button>
                )
              )}
            </>
          ) : (
            <>
              <label>
                Currency
                <select value={currency} onChange={(e) => choose(e.target.value)}>
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Budget amount
                <input
                  name="budget"
                  type="number"
                  min="0"
                  step=".01"
                  max="999999999.99"
                  key={currency}
                  defaultValue={current[currency] ? Number(current[currency]) / 100 : ''}
                />
              </label>
              <small>Separate from Finance. Clear the amount to remove this currency’s limit.</small>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={ctx.busy}>
            Save
          </button>
        </form>
      )}
    </PanelFrame>
  )
}
export function Wishlist({ ctx }: { ctx: Context }) {
  const totals = wishTotals(ctx.rows, preferences(ctx.profile))
  return (
    <section className="wishlist-summary stack">
      <div className="between">
        <h2>Still on your list</h2>
        <ToolButton ctx={ctx} name="Wishlist budget" />
      </div>
      {!totals.length && <p>Save a product link to start estimating the cost.</p>}
      {totals.map(({ currency, sum, unknown, remaining }) => (
        <div className="between" key={currency}>
          <div>
            <small>{currency} / Known prices</small>
            <h3>{money(sum, currency)}</h3>
          </div>
          <div>
            {remaining !== undefined ? (
              <strong>
                {money(Math.abs(remaining), currency)} {remaining >= 0 ? 'remaining' : 'over budget'}
              </strong>
            ) : (
              'No budget set'
            )}
            {unknown > 0 && <p>{unknown} without a price, excluded</p>}
          </div>
        </div>
      ))}
    </section>
  )
}
export function Goals({ ctx, day }: { ctx: Context; day: string }) {
  const goals = preferences(ctx.profile),
    totals = nutrition(ctx.rows, day)
  return (
    <>
      <div className="row">
        <button
          onClick={() => ctx.add('foods', { day, status: 'Consumed', basis: 'Serving', quantity: 1 })}
        >
          Log a meal
        </button>
        <ToolButton ctx={ctx} name="Daily goals" />
        <ToolButton ctx={ctx} name="Calculators" />
        <ToolButton ctx={ctx} name="Reminders" />
      </div>
      <div className="goal-line">
        {(Object.keys(targets) as (keyof typeof targets)[]).map((k) => (
          <ProgressRing
            key={k}
            label={targets[k] + (totals.unknown.has(k) ? ' (partial)' : '')}
            value={totals[k]}
            max={Number(goals[k])}
          />
        ))}
      </div>
    </>
  )
}
