import { useState } from 'react'
import { ArrowUpRight, ChevronDown, Flame, Medal, Sparkles } from 'lucide-react'
import { medals } from '../today'
import type { HomeProps, Page } from '../contract'
import Cookie from './Cookie'
import './companion.css'

type Tip = { message: string; label: string; open: () => void }

// Resolve suggestions on this device. No activity or profile data goes to a model.
function suggestions({ progress, tasks, week, next, enabled, layout, add, go }: HomeProps) {
  const today = week[week.length - 1]
  const tips: Tip[] = []
  const available = (page: Page) => enabled.includes(page) && !layout.hidden.includes(page)
  const pending = tasks.filter((t) => !t.done)
  if (next?.action === 'Resume workout') {
    tips.push({
      message: 'Your workout is still running. Pick up where you left off.',
      label: 'Continue training',
      open: next.open,
    })
  }
  if (progress.today >= 3 && available('Calendar')) {
    tips.push({
      message: 'You hit today’s goal. Take a breather or check what’s coming up.',
      label: 'See the week',
      open: () => go('Calendar'),
    })
  }
  if (available('Planner') && pending.length) {
    tips.push({
      message:
        pending.length === 1
          ? 'One task is left on today’s list. Want to finish it?'
          : 'You have ' + pending.length + ' tasks left today. Start with the shortest one.',
      label: 'See tasks',
      open: () => go('Planner'),
    })
  }
  if (available('Nutrition') && !today.meals) {
    tips.push({
      message: today.workouts
        ? 'Workout finished. Want to record your next meal?'
        : 'No meals logged yet today. Want to add one?',
      label: 'Record a meal',
      open: () => add('Nutrition'),
    })
  }
  if (available('Fitness') && next?.action !== 'Resume workout' && !today.workouts) {
    tips.push({
      message: 'Training today? Choose a saved routine or plan a rest day.',
      label: 'Open fitness',
      open: () => go('Fitness'),
    })
  }
  if (available('Planner') && !pending.length) {
    tips.push({
      message: today.tasks
        ? 'Today’s list is clear. What would make tomorrow easier?'
        : 'What’s one small thing you want to finish today?',
      label: 'Plan a task',
      open: () => add('Planner'),
    })
  }
  return tips
}

export function Companion({ home }: { home: HomeProps }) {
  const { progress: p, reduced } = home
  const [turn, tap] = useState(0)
  const tips = suggestions(home)
  const tip = tips[turn % tips.length]
  const next = medals[p.earned]
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="companion" aria-label="Chip and your progress">
      <button
        type="button"
        className="chip-avatar"
        aria-label="Ask Chip for another suggestion"
        title="Another suggestion"
        onClick={() => tap((n) => n + 1)}
      >
        <Cookie tier={p.tier} strength={p.strength} reduced={reduced} reaction={turn + p.today} />
      </button>
      <div className="chip-copy">
        <div className="chip-heading">
          <h2>Chip</h2>
          <span>{p.tier === 'cookie' ? 'Chocolate chip' : p.tier + ' medal'}</span>
        </div>
        <p aria-live="polite">{tip?.message ?? 'Welcome back. Your day is yours to plan.'}</p>
        {tip && (
          <button className="ghost chip-tip" onClick={tip.open}>
            {tip.label}
            <ArrowUpRight />
          </button>
        )}
      </div>
      <button className="chip-score" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span>
          <Flame />
          {p.streak} day{p.streak === 1 ? '' : 's'}
        </span>
        <span>
          <Sparkles />
          {p.points} pts
        </span>
        <span>
          <Medal />
          {p.earned}/3<span className="sr-only"> medals</span>
        </span>
        <ChevronDown />
      </button>
      {expanded && (
        <div className="chip-guide">
          <h3>
            {next
              ? next.days -
                p.days +
                ' more active ' +
                (next.days - p.days === 1 ? 'day' : 'days') +
                ' to ' +
                next.name
              : 'Diamond earned'}
          </h3>
          <ol>
            {medals.map((m) => (
              <li key={m.name} data-earned={p.days >= m.days}>
                <Medal />
                <strong>{m.name}</strong>
                <small>{p.days >= m.days ? 'Earned' : m.days + ' days'}</small>
              </li>
            ))}
          </ol>
          <p>
            Complete a task, finish a workout or log a meal to keep your daily streak. The first three
            each day earn 10 points apiece.
          </p>
          <p>
            Chip grows stronger with activity over the last 14 days. Medals count all saved active days,
            even after a break. Tap Chip for another suggestion.
          </p>
        </div>
      )}
    </section>
  )
}
