import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page, type Locator } from '@playwright/test'

// Test data stays on the isolated development server, including uploaded images.
export const test = base.extend<{ workspace: Page }>({
  page: async ({ page, baseURL }, run) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route(/^https?:/, (route) => {
      return new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort()
    })
    await run(page)
    expect(errors, 'Unexpected client errors').toEqual([])
  },
  workspace: async ({ page }, run) => {
    await signup(page)
    await run(page)
  },
})

export function button(view: Page | Locator, name: string) {
  return view.getByRole('button', { name, exact: true })
}

export function account() {
  return { email: `test-${randomUUID()}@example.invalid`, password: randomUUID() }
}

export async function authenticate(
  page: Page,
  credentials: ReturnType<typeof account>,
  signup: boolean,
) {
  if (page.url() === 'about:blank') await page.goto('/')
  await button(page, signup ? 'Get started' : 'Sign in')
    .first()
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill(credentials.email)
  await dialog.getByLabel('Password').fill(credentials.password)
  await button(dialog, signup ? 'Create account' : 'Sign in').click()
  if (signup) {
    await button(page, 'Skip for now').click()
    await expect(button(page, 'Skip for now')).toHaveCount(0)
  }
  await expect(page).toHaveURL(/\/app\b/)
}

export async function signup(page: Page) {
  const user = account()
  await authenticate(page, user, true)
  return user
}

export async function openModule(page: Page, name: string) {
  await button(page.getByRole('navigation', { name: 'Workspace' }), name).click()
  await expect(page).toHaveURL('/app/' + name.toLowerCase())
}

export async function add(page: Page, type: string, title: string) {
  await button(page, 'Add ' + type)
    .first()
    .click()
  const dialog = page.getByRole('dialog')
  if (['wish', 'garment', 'discovery'].includes(type)) await button(dialog, 'More details').click()
  await dialog.getByLabel('Title', { exact: true }).fill(title)
  return dialog
}

export async function save(dialog: Locator) {
  await button(dialog, 'Save').click()
  await expect(dialog).toBeHidden()
}

export async function fits(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: 'Page should reflow without sideways scrolling',
    })
    .toBeLessThanOrEqual(0)
}

export async function accessible(page: Page) {
  await fits(page)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const issues = violations.map(({ id, nodes }) => ({
    id,
    count: nodes.length,
    selector: nodes[0].target,
    issue: nodes[0].failureSummary,
  }))
  expect(issues).toEqual([])
}

export async function records(page: Page, kind: string) {
  const response = await page.request.get('/api/local')
  expect(response.ok()).toBeTruthy()
  const result: { records: Record<string, unknown>[] } = await response.json()
  return result.records.filter((row) => row.kind === kind)
}
