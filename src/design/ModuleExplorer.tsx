import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { icons } from './Primitives'
import { pageLabel, type Page } from '../contract'

type Sample = {
  page: Page
  summary: string
  title: string
  entries: [string, string][]
}

export const moduleAnchor = (page: Page) => 'tool-' + (page === 'Planner' ? 'Tasks' : page)

// The public preview has its own examples and never reads a workspace.
const samples: Sample[] = [
  {
    page: 'Planner',
    summary: 'Turn a plan into a checklist you can use again.',
    title: 'Before the ferry',
    entries: [
      ['Charge the camera', 'Done'],
      ['Pack the rain jacket', 'Done'],
      ['Pick up tickets', 'To do'],
    ],
  },
  {
    page: 'Calendar',
    summary: 'See events, deadlines and workouts together.',
    title: 'Sunday in Kochi',
    entries: [
      ['Morning run', '7:00 am'],
      ['Ferry to Fort Kochi', '9:30 am'],
      ['Meet Diya at the café', '11:00 am'],
    ],
  },
  {
    page: 'Notes',
    summary: 'Tag ideas and pin the ones you want to find first.',
    title: 'Photo walk ideas',
    entries: [
      ['Ferry windows in the rain', 'Pinned'],
      ['Painted doors on Princess Street', 'Idea'],
      ['Fishing nets at dusk', 'Idea'],
    ],
  },
  {
    page: 'Fitness',
    summary: 'Plan sessions and compare the sets you complete.',
    title: 'Before breakfast',
    entries: [
      ['Squats', '3 × 10'],
      ['Push-ups', '3 × 8'],
      ['Calf raises', '3 × 12'],
    ],
  },
  {
    page: 'Nutrition',
    summary: 'Track meals, supplements and water during the day.',
    title: 'Water on the go',
    entries: [
      ['Before the run', '250 ml'],
      ['After breakfast', '500 ml'],
      ['On the ferry', '250 ml'],
    ],
  },
  {
    page: 'Wardrobe',
    summary: 'Put together outfits from clothes you own.',
    title: 'A rainy Sunday',
    entries: [
      ['Linen shirt', 'Ivory'],
      ['Rain jacket', 'Cherry'],
      ['Walking shoes', 'Black'],
    ],
  },
  {
    page: 'Shopping',
    summary: 'Keep links and prices with the things you want to buy.',
    title: 'For the weekend',
    entries: [
      ['Waterproof camera sleeve', '₹650'],
      ['Travel journal', '₹180'],
      ['Film roll', '₹900'],
    ],
  },
  {
    page: 'Finance',
    summary: 'Compare spending with your monthly budget.',
    title: 'Travel expenses',
    entries: [
      ['Ferry tickets', '₹80'],
      ['Lunch', '₹420'],
      ['Auto ride', '₹150'],
    ],
  },
  {
    page: 'Entertainment',
    summary: 'Keep a watchlist with the reason each title caught your eye.',
    title: 'Films for the train',
    entries: [
      ['A film my sister recommended', 'Saved'],
      ['The coast documentary', 'Watching'],
      ['A short about trains', 'Watched'],
    ],
  },
  {
    page: 'Collections',
    summary: 'Group saved places and links by interest.',
    title: 'Fort Kochi stops',
    entries: [
      ['A courtyard café', 'Breakfast'],
      ['Print studio', 'Art'],
      ['Waterfront walk', 'Sunset'],
    ],
  },
  {
    page: 'Inbox',
    summary: 'Capture a thought or screenshot and sort it later.',
    title: 'On the way home',
    entries: [
      ['Café receipt', 'Photo'],
      ['Ferry timetable', 'Link'],
      ['Send the photos to Diya', 'Note'],
    ],
  },
]

// Dotted wave bands echo the point cloud above the fold.
const waves = (
  <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 23 }, (_, i) => {
      const y = 122 + i * 4
      return (
        <path
          key={i}
          d={`M-10 ${y - 18} Q 96 ${y - 88 + i * 4} 230 ${y + 10} T 455 ${y - 16} T 660 ${y - 12}`}
          fill="none"
          stroke={i < 11 ? 'var(--demo)' : 'var(--dusk)'}
          strokeWidth={1.6 + i * 0.22}
          strokeDasharray="0.1 6"
          strokeLinecap="round"
        />
      )
    })}
  </svg>
)

export function ModuleExplorer() {
  const location = useLocation()
  const book = useRef<HTMLDivElement>(null)
  const [choice, select] = useState(0)
  const [hover, preview] = useState<number>()
  const current = hover ?? choice
  const { page, summary, title, entries } = samples[current]
  const choose = (i: number) => {
    preview(undefined)
    select(i)
  }
  // A repeated visit to the same suggestion should also restore its example.
  useLayoutEffect(() => {
    const hash = location.hash === '#tool-Planner' ? '#tool-Tasks' : location.hash
    const index = samples.findIndex(({ page }) => hash === '#' + moduleAnchor(page))
    if (index < 0) return
    choose(index)
    book.current?.focus({ preventScroll: true })
    book.current?.scrollIntoView({ block: 'center' })
  }, [location])
  return (
    <section className="module-gallery" id="modules" aria-labelledby="mods-title">
      <div className="directory-head">
        <h2 id="mods-title">
          A weekend in <em>Kochi.</em>
        </h2>
        <p>Explore one trip across {samples.length} modules. Use Settings to hide optional modules.</p>
      </div>
      <div
        className="module-index"
        role="group"
        aria-label="Module examples"
        onPointerLeave={() => preview(undefined)}
      >
        {samples.map(({ page: name }, i) => {
          const Icon = icons[name]
          return (
            <button
              key={name}
              id={moduleAnchor(name)}
              aria-pressed={choice === i}
              data-preview={current === i}
              aria-controls="module-sample"
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse' && matchMedia('(hover:hover) and (pointer:fine)').matches)
                  preview(i)
              }}
              onFocus={() => preview(undefined)}
              onClick={() => choose(i)}
            >
              <Icon size={18} aria-hidden="true" />
              {pageLabel(name)}
            </button>
          )
        })}
      </div>
      <div
        ref={book}
        className="sample-book"
        id="module-sample"
        tabIndex={-1}
        role="group"
        aria-label="Trip example"
      >
        <div className="sample-controls">
          <button
            className="icon-btn"
            aria-label="Previous module"
            onClick={() => choose((choice + samples.length - 1) % samples.length)}
          >
            <ArrowLeft size={19} />
          </button>
          <span>Example · {pageLabel(page)}</span>
          <select
            aria-label="Module example"
            value={choice}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {samples.map(({ page }, i) => (
              <option key={page} value={i}>
                {pageLabel(page)}
              </option>
            ))}
          </select>
          <button
            className="icon-btn"
            aria-label="Next module"
            onClick={() => choose((choice + 1) % samples.length)}
          >
            <ArrowRight size={19} />
          </button>
        </div>
        <div className="coast" aria-hidden="true">
          <i style={{ transform: 'translateX(' + current * 32 + '%)' }} />
          {waves}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className="sample-sheet" key={page}>
            <h3>{title}</h3>
            <dl>
              {entries.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p>{summary}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
