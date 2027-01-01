import { Companion } from './Companion'
import { ActivityChart } from './ActivityChart'
import { useEffect, useState } from 'react'
import {
  ChevronUp,
  Trophy,
  Zap,
  ChevronDown,
  Pin,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Bell,
  Check,
  Circle,
  House,
  LayoutGrid,
  LogOut,
  PanelLeft,
  Plus,
  Search,
  MessageCircle,
  X,
} from 'lucide-react'
import { normalizeLayout } from './layout'
import { MotionConfig } from 'motion/react'
import * as Dialog from '@radix-ui/react-dialog'
import { Brand, icons } from './Primitives'
import './shell.css'
import { device } from '../api'
import { ThemeSwitch } from './theme'
import { pageLabel, type ShellProps, type HomeProps, type Page } from '../contract'

export function Shell(props: ShellProps) {
  const { page, enabled, go, logout, search, capture, reminders, children, name, reduced } = props
  const [collapsed, collapse] = useState(false)
  const [open, show] = useState(false)
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('[role="dialog"]')
      ) {
        e.preventDefault()
        search()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [search])
  const link = (target: Page) => {
    const Icon = icons[target]
    return (
      <button
        key={target}
        className={['Fitness', 'Wardrobe'].includes(target) ? 'group-start' : undefined}
        aria-current={page === target ? 'page' : undefined}
        aria-label={pageLabel(target)}
        title={pageLabel(target)}
        onClick={() => {
          show(false)
          go(target)
        }}
      >
        <Icon />
        <span>{pageLabel(target)}</span>
      </button>
    )
  }
  const links = enabled.filter((target) => target !== 'Settings').map(link)
  const signOut = (
    <button
      className="ghost"
      aria-label={device ? 'Close workspace' : 'Sign out'}
      title={device ? 'Close workspace' : 'Sign out'}
      onClick={logout}
    >
      <LogOut />
      <span>{device ? 'Close workspace' : 'Sign out'}</span>
    </button>
  )
  const calendar = enabled.includes('Calendar')
  return (
    <MotionConfig
      reducedMotion={reduced || document.documentElement.dataset.motion === 'subtle' ? 'always' : 'user'}
    >
      <div className="workspace" data-collapsed={collapsed}>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <aside className="sidebar">
          <div className="between">
            <Brand />
            <button
              className="icon-btn"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
            </button>
          </div>
          <button
            className="primary rail-capture"
            aria-label="Capture"
            title="Capture"
            onClick={capture}
          >
            <Plus />
            <span>Capture</span>
          </button>
          <nav aria-label="Workspace">
            <div className="section-links">{links}</div>
            {link('Settings')}
          </nav>
          {signOut}
        </aside>
        <div className="app-body">
          <header className="app-top">
            <button className="ghost phone-brand" aria-label="YourVerse home" onClick={() => go('Home')}>
              <Brand />
            </button>
            <div className="search-action">
              <button
                className="find"
                aria-label="Search"
                aria-keyshortcuts="Control+k Meta+k"
                onClick={search}
              >
                <Search />
                <span>Search</span>
              </button>
              <kbd aria-hidden="true">
                {/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
              </kbd>
            </div>
            <button className="primary quick" onClick={capture}>
              <Plus />
              Capture
            </button>
            {calendar && (
              <button
                className="icon-btn notices"
                aria-label={'Calendar, ' + reminders + ' due reminders'}
                onClick={() => go('Calendar')}
              >
                <Bell />
                {reminders > 0 && <span>{reminders}</span>}
              </button>
            )}
            <ThemeSwitch {...props} />
            <button
              className="avatar"
              aria-label="Profile settings"
              title={name}
              onClick={() => go('Settings')}
            >
              {name.slice(0, 1).toUpperCase() || 'Y'}
            </button>
          </header>
          <main id="main" tabIndex={-1}>
            {children}
          </main>
        </div>
        <nav className="tab-bar" aria-label="Shortcuts">
          <button aria-current={page === 'Home' ? 'page' : undefined} onClick={() => go('Home')}>
            <House />
            Home
          </button>
          <Dialog.Root open={open} onOpenChange={show}>
            <Dialog.Trigger aria-current={!['Home', 'Settings'].includes(page) ? 'true' : undefined}>
              <LayoutGrid />
              Modules
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="overlay" />
              <Dialog.Content className="dialog launcher" aria-describedby={undefined}>
                <div className="between">
                  <Dialog.Title>Modules</Dialog.Title>
                  <Dialog.Close className="icon-btn" aria-label="Close">
                    <X />
                  </Dialog.Close>
                </div>
                <div className="module-links">{links}</div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <button className="add-circle" onClick={capture}>
            <Plus />
            Capture
          </button>
          <button onClick={search}>
            <MessageCircle />
            Ask
          </button>
          <button aria-current={page === 'Settings' ? 'page' : undefined} onClick={() => go('Settings')}>
            <icons.Settings />
            Settings
          </button>
        </nav>
      </div>
    </MotionConfig>
  )
}

export function Home(props: HomeProps) {
  const {
    today,
    name,
    tasks,
    workouts,
    sets,
    spent,
    budget,
    budgetRatio,
    agenda,
    memories,
    calories,
    water,
    protein,
    enabled,
    go,
    add,
    capture,
    complete,
  } = props
  const date = new Date(today + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  const done = tasks.filter((t) => t.done).length
  const heading = (target: Page, title: string) => {
    return (
      <h2>
        <button className="card-link" onClick={() => go(target)}>
          {title}
        </button>
      </h2>
    )
  }
  function empty(module: Page, message: string, action: string) {
    return (
      <div className="dashboard-empty">
        <span>{message}</span>
        <button onClick={() => (module === 'Collections' ? capture() : add(module))}>
          <Plus />
          {action}
        </button>
      </div>
    )
  }
  const summary: Partial<Record<Page, React.ReactNode>> = {
    Planner: (
      <div className="card task-list">
        {heading('Planner', 'Today’s tasks')}
        {!!tasks.length && (
          <div className="between">
            <progress aria-label="Tasks completed" value={done} max={tasks.length} />
            <small className="muted">
              {done} of {tasks.length} complete
            </small>
          </div>
        )}
        {tasks.length ? (
          <div className="list">
            {tasks.slice(0, 5).map((t) => (
              <button className="task" key={t.id} aria-pressed={t.done} onClick={() => complete(t.id)}>
                {t.done ? <Check /> : <Circle />}
                <span>{t.title}</span>
                <small>{t.time}</small>
              </button>
            ))}
          </div>
        ) : (
          empty('Planner', 'No tasks due today.', 'Add task')
        )}
      </div>
    ),
    Calendar: (
      <div className="card timetable">
        {heading('Calendar', 'Agenda')}
        {agenda.length ? (
          <ul className="list">
            {agenda.slice(0, 5).map((e, i) => (
              <li className="item" key={i}>
                <small className="muted">{e.time}</small>
                <button className="ghost" onClick={e.open}>
                  {e.title}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          empty('Calendar', 'Your schedule is clear.', 'Add event')
        )}
      </div>
    ),
    Fitness: (
      <section className="day-reading">
        {heading('Fitness', 'Fitness')}
        <p className="metric">
          {workouts}
          <small> workout{workouts === 1 ? '' : 's'}</small>
        </p>
        <p className="muted">{sets} sets today</p>
      </section>
    ),
    Nutrition: (
      <section className="day-reading">
        {heading('Nutrition', 'Nutrition')}
        <p className="metric">
          {Math.round(calories)}
          <small> kcal</small>
        </p>
        <p className="muted">
          {Math.round(protein)} g protein, {Math.round(water)} ml water
        </p>
        {props.incomplete && (
          <small className="muted">Some nutrition values are missing. Totals are partial.</small>
        )}
      </section>
    ),
    Finance: (
      <section className="day-reading">
        {heading('Finance', 'Spending')}
        <p className="metric">{spent}</p>
        <p className="muted">{budget ? 'of ' + budget + ' budget' : 'This month'}</p>
        {budget && <progress aria-label="Monthly budget used" value={budgetRatio} max={1} />}
      </section>
    ),
    Collections: (
      <div className="card recent">
        {heading('Collections', 'Supermemory')}
        {memories.length ? (
          <ul className="list">
            {memories.slice(0, 4).map((i) => (
              <li className="item" key={i.id}>
                <button className="ghost" onClick={i.open ?? (() => go('Collections'))}>
                  {i.title}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          empty('Collections', 'Save a thought, link or screenshot.', 'Capture something')
        )}
      </div>
    ),
  }
  const { layout, saveLayout, next, revisit } = props
  const [arrange, customizing] = useState(false)
  const [dismissed, dismiss] = useState(false)
  const { pins, hidden, order } = layout
  const grouped = [...order.filter((p) => pins.includes(p)), ...order.filter((p) => !pins.includes(p))]
  const visible = grouped.filter((p) => enabled.includes(p) && (arrange || !hidden.includes(p)))
  function move(mod: Page, by: number) {
    const same = visible.filter((p) => pins.includes(p) === pins.includes(mod))
    const other = same[same.indexOf(mod) + by]
    if (other)
      saveLayout({ ...layout, order: order.map((p) => (p === mod ? other : p === other ? mod : p)) })
  }
  const toggleSlot = (list: Page[], mod: Page) =>
    list.includes(mod) ? list.filter((p) => p !== mod) : [...list, mod]
  const planner = enabled.includes('Planner') && !hidden.includes('Planner')
  const lanes = [
    ['Planner', 'tasks', 'Tasks completed'],
    ['Fitness', 'workouts', 'Workouts finished'],
    ['Nutrition', 'meals', 'Meals logged'],
  ] as const
  const activeLanes = lanes.filter(([p]) => enabled.includes(p) && !hidden.includes(p))
  const [metric, setMetric] = useState<string>('tasks')
  const lane = activeLanes.find(([, key]) => key === metric) ?? activeLanes[0]
  const current = props.week[props.week.length - 1]
  const score = props.progress.today
  const [quest, showQuest] = useState(false)
  const shortcuts = [
    ['Notes', 'New note'],
    ['Fitness', 'Log workout'],
    ['Nutrition', 'Log food'],
  ] as const
  const actions = shortcuts.filter(([p]) => enabled.includes(p) && !hidden.includes(p))
  const detail = next?.detail.replace('Today · ' + today, 'Today').replaceAll(' · ', ', ')
  return (
    <div className="page dashboard">
      <div className="page-head">
        <div className="day-title">
          <h1>{name ? 'Hello, ' + name.split(' ')[0] : 'Today'}</h1>
          <time dateTime={today}>{date}</time>
        </div>
        <div className="row">
          <button onClick={() => customizing(!arrange)} aria-expanded={arrange}>
            <SlidersHorizontal />
            {arrange ? 'Done arranging' : 'Arrange dashboard'}
          </button>
          <button onClick={props.search}>
            <MessageCircle />
            Ask YourVerse
          </button>
        </div>
      </div>
      {props.layoutError && (
        <p role="status">Layout changes will only last until you leave this page.</p>
      )}
      <div className="day-layout">
        <div className="day-main">
          {arrange ? (
            <section className="layout-prefs">
              <p>Pin, hide or move summaries on this device. Your records stay in place.</p>
              <label className="check">
                <input
                  type="checkbox"
                  checked={layout.rediscover}
                  onChange={(e) => saveLayout({ ...layout, rediscover: e.target.checked })}
                />
                Rediscover older saves weekly
              </label>
              <button onClick={() => saveLayout(normalizeLayout(null))}>Reset layout</button>
            </section>
          ) : (
            <section className="next-item">
              <div>
                <div className="next-time">
                  <span>Next up</span>
                  {detail && <span>{detail}</span>}
                </div>
                <h2>
                  {next && <span className="sr-only">Next up, </span>}
                  {next?.title ?? (planner ? 'Plan your day' : 'Save a thought')}
                </h2>
                {!next && (
                  <p>
                    {planner
                      ? 'Give a task a time or leave it open.'
                      : 'Keep a link, screenshot or idea for later.'}
                  </p>
                )}
              </div>
              {lane && (
                <button className="daily-quest" aria-expanded={quest} onClick={() => showQuest(!quest)}>
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="43" />
                    <circle
                      cx="50"
                      cy="50"
                      r="43"
                      pathLength="3"
                      strokeDasharray={Math.min(score, 3) + ' 3'}
                    />
                  </svg>
                  <span key={score}>
                    {score >= 3 ? <Trophy /> : <Zap />}
                    {Math.min(3, score)}/3
                  </span>
                  <small>{score >= 3 ? 'Goal met' : 'Daily goal'}</small>
                </button>
              )}
              <button
                className="primary"
                onClick={next?.open ?? (planner ? () => add('Planner') : capture)}
              >
                {next?.action ?? (planner ? 'Create a task' : 'New capture')}
              </button>
              {quest && lane && (
                <div className="quest-details">
                  <strong>Complete any three today</strong>
                  <p>{activeLanes.map(([, key, label]) => label + ' ' + current[key]).join(' · ')}</p>
                  <small>Each counts once, even with a hidden summary. Your goal resets tomorrow.</small>
                </div>
              )}
            </section>
          )}
          {!arrange && !!lane && <Companion home={props} />}
          <div className="bento">
            {visible.map((mod) => {
              const same = visible.filter((p) => pins.includes(p) === pins.includes(mod))
              return (
                <div key={mod} className={'summary summary-' + mod}>
                  {arrange && (
                    <div className="arrange">
                      <span>{pageLabel(mod)}</span>
                      <button
                        className="icon-btn"
                        aria-label={'Move ' + pageLabel(mod) + ' up'}
                        disabled={same[0] === mod}
                        onClick={() => move(mod, -1)}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={'Move ' + pageLabel(mod) + ' down'}
                        disabled={same.at(-1) === mod}
                        onClick={() => move(mod, 1)}
                      >
                        <ChevronDown />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={'Pin ' + pageLabel(mod)}
                        aria-pressed={pins.includes(mod)}
                        disabled={hidden.includes(mod)}
                        onClick={() => saveLayout({ ...layout, pins: toggleSlot(pins, mod) })}
                      >
                        <Pin />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={(hidden.includes(mod) ? 'Show ' : 'Hide ') + pageLabel(mod)}
                        onClick={() => saveLayout({ ...layout, hidden: toggleSlot(hidden, mod) })}
                      >
                        {hidden.includes(mod) ? <EyeOff /> : <Eye />}
                      </button>
                    </div>
                  )}
                  {!arrange && summary[mod]}
                </div>
              )
            })}
          </div>
        </div>
        {!arrange && (actions.length > 0 || activeLanes.length > 0 || (revisit && !dismissed)) && (
          <aside className="day-side" aria-label="Activity and shortcuts">
            {actions.length > 0 && (
              <section className="day-actions">
                <h2>Quick add</h2>
                {actions.map(([page, label]) => {
                  const Icon = icons[page]
                  return (
                    <button key={page} onClick={() => add(page)}>
                      <Icon />
                      {label}
                      <Plus />
                    </button>
                  )
                })}
              </section>
            )}
            {activeLanes.length > 0 && (
              <section className="week-log">
                <div className="between">
                  <h2>Your week</h2>
                  <small className="muted">Last 7 days</small>
                </div>
                <div className="metrics" role="group" aria-label="Weekly activity">
                  {activeLanes.map(([page, key, label]) => (
                    <button key={key} aria-pressed={lane[1] === key} onClick={() => setMetric(key)}>
                      <strong>{props.week.reduce((sum, entry) => sum + entry[key], 0)}</strong>
                      {pageLabel(page)}
                      <span className="sr-only">{label}</span>
                    </button>
                  ))}
                </div>
                <ActivityChart
                  key={lane[1]}
                  points={props.week.map((day) => ({ day: day.day, value: day[lane[1]] }))}
                />
                <button className="ghost weekly-link" onClick={() => go(lane[0])}>
                  {lane[2]} ↗
                </button>
                <details>
                  <summary>Daily breakdown</summary>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Day</th>
                        {activeLanes.map(([, key]) => (
                          <th key={key} scope="col">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {props.week.map((entry) => (
                        <tr key={entry.day}>
                          <th scope="row">
                            <time dateTime={entry.day}>
                              {new Date(entry.day + 'T12:00').toLocaleDateString(undefined, {
                                weekday: 'short',
                                day: 'numeric',
                              })}
                            </time>
                          </th>
                          {activeLanes.map(([, key]) => (
                            <td key={key}>{entry[key]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </section>
            )}
            {revisit && !dismissed && (
              <section className="rediscover">
                <h2>Rediscover</h2>
                <h3>{revisit.title}</h3>
                <p>{revisit.reason}</p>
                <div className="row">
                  <button onClick={revisit.open}>Open</button>
                  <button className="ghost" onClick={() => dismiss(true)}>
                    Dismiss
                  </button>
                </div>
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
