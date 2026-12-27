import type { Layout } from './design/layout'
import type { ReactNode } from 'react'
export const pages = [
  'Home',
  'Inbox',
  'Planner',
  'Calendar',
  'Notes',
  'Fitness',
  'Nutrition',
  'Wardrobe',
  'Shopping',
  'Finance',
  'Entertainment',
  'Collections',
  'Settings',
] as const
export type Page = (typeof pages)[number]
// Stored layout and profile preferences still refer to the original module IDs.
export const pageLabel = (page: Page) =>
  page === 'Collections' ? 'Supermemory' : page === 'Planner' ? 'Tasks' : page
export const pagePath = (page: Page) => (page === 'Planner' ? 'tasks' : page.toLowerCase())
export const palettes = {
  blue: 'Ocean & Ice',
  burgundy: 'Burgundy & Ivory',
  pine: 'Pine & Linen',
  plum: 'Plum & Lilac',
  espresso: 'Espresso & Honey',
  teal: 'Teal & Pearl',
  monochrome: 'Monochrome',
}
export type Palette = keyof typeof palettes
export interface Appearance {
  palette: Palette
  setPalette: (palette: Palette) => void
  dark: boolean
  reduced: boolean
  toggleTheme: () => void
}
export type OAuthProvider = 'github' | 'google' | 'apple'
export type AuthAction = 'browser' | 'login' | 'signup' | OAuthProvider
export interface LandingProps extends Appearance {
  local: boolean
  onAuth: (mode: AuthAction, email?: string, password?: string) => Promise<void>
  error: string
  busy: boolean
  legal: (page: 'Privacy' | 'Terms') => void
}
export interface Navigation {
  go: (page: Page) => void
  enabled: Page[]
  name: string
  capture: () => void
  search: () => void
}
export interface ShellProps extends Navigation, Appearance {
  page: Page
  reminders: number
  children: ReactNode
  logout: () => void
}
export interface HomeProps extends Navigation {
  layout: Layout
  saveLayout: (value: Layout) => void
  layoutError: boolean
  next?: { title: string; detail: string; action: string; open: () => void }
  revisit?: { title: string; reason: string; open: () => void }
  week: { day: string; tasks: number; workouts: number; meals: number }[]
  incomplete?: boolean
  today: string
  tasks: { id: string; title: string; done: boolean; time: string }[]
  complete: (id: string) => void
  add: (page: Page) => void
  calories: number
  protein: number
  water: number
  workouts: number
  sets: number
  spent: string
  budget: string
  budgetRatio: number
  inbox: { title: string; id: string; open?: () => void }[]
  agenda: { title: string; time: string; open: () => void }[]
}
