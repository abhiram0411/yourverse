import { expect } from '@playwright/test'
import { accessible, add, button, fits, openModule, records, save, signup, test } from './helpers'

test('the workspace ignores legacy colours and keeps monochrome across modes', async ({
  workspace: page,
}) => {
  await page.evaluate(() => localStorage.setItem('vyra-palette', 'burgundy'))
  await openModule(page, 'Settings')
  await page.reload()
  await expect(page.getByRole('group', { name: 'Colour palette' })).toHaveCount(0)
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-palette', 'monochrome')
  await expect(root).toHaveCSS('background-color', 'rgb(244, 244, 244)')
  const appearance = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Appearance' }) })
    .last()
  await button(appearance, 'Switch to dark mode').click()
  await page.reload()
  await expect(root).toHaveCSS('background-color', 'rgb(18, 18, 18)')
  await expect(root).toHaveCSS('accent-color', 'rgb(237, 237, 237)')
  await accessible(page)
})

test('motion style survives reload and respects system changes without losing the choice', async ({
  workspace: page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openModule(page, 'Settings')
  const style = page.getByLabel('Motion style', { exact: true })
  const root = page.locator('html')
  await style.selectOption('subtle')
  await expect(root).toHaveAttribute('data-motion', 'subtle')
  await page.reload()
  await expect(style).toHaveValue('subtle')
  await expect(root).toHaveAttribute('data-motion', 'subtle')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(root).toHaveAttribute('data-motion', 'reduced')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(root).toHaveAttribute('data-motion', 'subtle')
})

test('keyboard dashboard order survives reload and stays private to this account', async ({
  workspace: page,
}) => {
  const first = page.locator('.bento > .summary').first()
  await expect(first).toHaveClass(/\bsummary-Planner\b/)
  await button(page, 'Arrange dashboard').press('Enter')
  await button(page, 'Move Calendar up').press('Space')
  await button(page, 'Done arranging').press('Enter')
  await expect(button(page, 'Arrange dashboard')).toBeVisible()
  await expect(first).toHaveClass(/\bsummary-Calendar\b/)
  await page.reload()
  await expect(first).toHaveClass(/\bsummary-Calendar\b/)
  await button(page, 'Sign out').click()
  await expect(button(page, 'Get started').first()).toBeVisible()
  await signup(page)
  await expect(first).toHaveClass(/\bsummary-Planner\b/)
})

test('Next up and dashboard controls fit at 320 px and the drawer returns focus', async ({
  workspace: page,
}) => {
  await page.setViewportSize({ width: 320, height: 670 })
  await expect(page.getByText('Next up', { exact: true })).toBeVisible()
  await fits(page)
  await button(page, 'Arrange dashboard').press('Enter')
  await expect(button(page, 'Move Calendar up')).toBeVisible()
  await fits(page)
  await button(page, 'Done arranging').press('Enter')
  const trigger = button(page, 'Modules')
  await trigger.press('Enter')
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()
  await fits(page)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('retry after a lost purchase response keeps one expense and one opted-in garment', async ({
  workspace: page,
}) => {
  await openModule(page, 'Shopping')
  const title = 'Canvas bag'
  const dialog = await add(page, 'wish', title)
  await save(dialog)
  await button(page, 'Purchase').click()
  await dialog.getByLabel('Actual cost').fill('420.50')
  const wardrobe = dialog.getByLabel('Add to Wardrobe')
  await expect(wardrobe).not.toBeChecked()
  await wardrobe.check()
  await dialog.getByLabel('Garment type').selectOption('Accessory')
  const confirm = button(dialog, 'Confirm purchase')
  // Let the real disposable database commit. Only the acknowledgement is lost.
  const saves: string[] = []
  await page.route('**/api/local', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST' || request.postDataJSON().action !== 'save') return route.fallback()
    saves.push(request.postData()!)
    if (saves.length > 1) return route.fallback()
    const response = await route.fetch()
    expect(response.ok()).toBe(true)
    await route.abort('connectionreset')
  })
  await confirm.click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  expect(saves).toHaveLength(1)
  const wishes = await records(page, 'wishes')
  const expenses = await records(page, 'transactions')
  const items = await records(page, 'inventory')
  expect(wishes).toMatchObject([{ title, status: 'Purchased' }])
  expect(expenses).toMatchObject([{ wish: wishes[0].id, amount: 42050, status: 'Expense' }])
  expect(items).toMatchObject([{ wish: wishes[0].id, quantity: 1, garment: 'Accessory' }])
  await confirm.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('article').getByText('Purchased', { exact: true })).toBeVisible()
  // Reconciliation may avoid a second write. Any replay must reuse the entire intent.
  expect(saves.length).toBeLessThanOrEqual(2)
  if (saves.length === 2) expect(JSON.parse(saves[1])).toEqual(JSON.parse(saves[0]))
  expect(await records(page, 'wishes')).toEqual(wishes)
  expect(await records(page, 'transactions')).toEqual(expenses)
  expect(await records(page, 'inventory')).toEqual(items)
})

test('Entertainment photo zoom, Back and Escape preserve the filtered source and focus', async ({
  workspace: page,
}) => {
  await openModule(page, 'Entertainment')
  const title = 'Northern lights'
  const reason = 'Weekend astronomy club'
  const editor = await add(page, 'title', title)
  await editor.getByLabel('Why I saved this').fill(reason)
  await editor.getByLabel('Photo', { exact: true }).setInputFiles('public/design/living-orb-640.webp')
  await expect(button(editor, 'Remove photo')).toBeVisible()
  await save(editor)
  const filter = page.getByRole('searchbox', { name: 'Filter Entertainment' })
  await filter.fill('astronomy')
  const opener = button(page, 'Open ' + title)
  const detail = page.getByRole('dialog', { name: title })
  await opener.press('Enter')
  await expect(detail.getByText(reason, { exact: true })).toBeVisible()
  const zoom = detail.getByLabel('Photo zoom')
  await button(detail, 'Zoom in').click()
  await expect(zoom).toHaveText('125%')
  await button(detail, 'Zoom out').click()
  await expect(zoom).toHaveText('100%')
  await button(detail, 'Back').click()
  await expect(detail).toBeHidden()
  await expect(opener).toBeFocused()
  await expect(filter).toHaveValue('astronomy')
  await opener.press('Enter')
  await expect(detail).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(detail).toBeHidden()
  await expect(opener).toBeFocused()
  await expect(filter).toHaveValue('astronomy')
})

test('Capture jumps to accessible inputs and Calendar returns to the selected date', async ({
  workspace: page,
}) => {
  await button(page, 'Capture').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'Link').click()
  await expect(dialog.getByLabel('URL', { exact: true })).toBeFocused()
  await button(dialog, 'Text').click()
  await expect(dialog.getByLabel('Title', { exact: true })).toBeFocused()
  await button(dialog, 'Cancel').click()
  expect(await records(page, 'captures')).toEqual([])
  await openModule(page, 'Calendar')
  const day = page.locator('.month button[aria-pressed=true]')
  const date = await day.getAttribute('aria-label')
  await day.press('Enter')
  await expect(button(page, 'Back to month')).toBeFocused()
  await button(page, 'Back to month').press('Enter')
  await expect(day).toBeFocused()
  await expect(day).toHaveAttribute('aria-label', date!)
})

test('Wardrobe swap saves the chosen available garments and leaves inventory intact', async ({
  workspace: page,
}) => {
  await openModule(page, 'Wardrobe')
  for (const [title, kind] of [
    ['One', 'Top'],
    ['Two', 'Top'],
    ['Blue', 'Bottom'],
  ]) {
    const editor = await add(page, 'garment', title)
    await editor.getByLabel('Garment type').selectOption({ label: kind })
    await save(editor)
  }
  const card = page.locator('.wardrobe-stage').first()
  const tops = card.getByRole('combobox', { name: 'Swap Top' })
  const first = await tops.inputValue()
  await button(page, 'Random outfit').click()
  await expect(tops).not.toHaveValue(first)
  expect(await records(page, 'outfits')).toEqual([])
  const other = await tops.locator('option:not(:checked)').first().getAttribute('value')
  const before = await records(page, 'inventory')
  await tops.selectOption(other!)
  await button(card, 'Save outfit').click()
  await save(page.getByRole('dialog'))
  const saved = await records(page, 'outfits')
  expect(saved).toHaveLength(1)
  expect(saved[0].pieces).toContain(other)
  expect(await records(page, 'inventory')).toEqual(before)
})

test('daily goal and weekly activity use saved data and selectable days', async ({
  workspace: page,
}) => {
  const goal = page.getByRole('button', { name: /Daily goal/ })
  await goal.click()
  await expect(page.getByText('Complete any three today')).toBeVisible()
  const week = page.locator('.week-log')
  const workouts = week.getByRole('group').getByRole('button', { name: /Workouts finished/ })
  await workouts.click()
  await expect(workouts).toHaveAttribute('aria-pressed', 'true')
  const days = week.locator('.activity-bars button')
  await expect(days).toHaveCount(7)
  await days.first().click()
  await expect(days.first()).toHaveAttribute('aria-pressed', 'true')
  await fits(page)
  await openModule(page, 'Tasks')
  await page.getByLabel('New task', { exact: true }).fill('Collect groceries')
  await page.getByLabel('New task', { exact: true }).press('Enter')
  await button(page, 'Complete task').click()
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Home' }).click()
  await expect(goal).toContainText('1/3')
})

test.describe('mobile settings', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 750 },
    reducedMotion: 'no-preference',
  })
  test('native swipe after closing Modules and sign out from Settings', async ({ workspace: page }) => {
    await button(page, 'Modules').tap()
    const drawer = page.getByRole('dialog')
    await expect(button(drawer, 'Sign out')).toHaveCount(0)
    await expect(button(drawer, 'Settings')).toHaveCount(0)
    await button(drawer, 'Close').tap()
    await button(page, 'Settings').tap()
    await expect(drawer).toBeHidden()
    await expect(button(page, 'Sign out')).toBeVisible()
    const session = await page.context().newCDPSession(page)
    const swipe = async (start: number, distance: number) => {
      for (let step = 0; step <= 10; step++) {
        await session.send('Input.dispatchTouchEvent', {
          type: step === 0 ? 'touchStart' : 'touchMove',
          touchPoints: [{ x: 165, y: start + (step * distance) / 10 }],
        })
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
      }
      // Pause the simulated finger at the end to avoid inertial scrolling.
      await page.waitForTimeout(180)
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await swipe(550, -300)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(80)
    await fits(page)
    await swipe(105, 500)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await button(page, 'Sign out').tap()
    await expect(page.locator('.landing')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'blue')
  })
})

test('feedback keeps an unsent draft and confirms only a saved message', async ({ workspace: page }) => {
  await page.route('https://challenges.cloudflare.com/turnstile/**', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: "window.turnstile = {render: (el, options) => {options.callback(options.action);return 'local'}, remove:()=>{}}",
    }),
  )
  const submissions: Record<string, string>[] = []
  await page.route(
    'https://yourverse-feedback.abhiramdasari-0411.workers.dev/feedback',
    async (route) => {
      if (route.request().method() === 'POST') submissions.push(route.request().postDataJSON())
      await route.fulfill({
        status: submissions.length === 1 ? 429 : 202,
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    },
  )
  await openModule(page, 'Settings')
  await button(page, 'Edit profile').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Display name').fill('Ash')
  await save(dialog)
  const field = page.getByLabel('What could we improve?')
  const submit = button(page, 'Send feedback')
  await expect(submit).toBeDisabled()
  await field.fill('Please add a reminder.')
  await submit.click()
  await expect(page.getByText(/limit has been reached/)).toBeVisible()
  await expect(field).toHaveValue('Please add a reminder.')
  await submit.click()
  await expect(page.getByText(/feedback was saved/)).toBeVisible()
  await expect(field).toHaveValue('')
  expect(submissions).toEqual(
    [0, 1].map(() => ({
      id: submissions[0].id,
      displayName: 'Ash',
      message: 'Please add a reminder.',
      token: 'feedback',
    })),
  )
})

test('Chip responds to activity, shows medals and keeps earned points after reload', async ({
  workspace: page,
}) => {
  const panel = page.getByRole('region', { name: 'Chip and your progress' })
  const score = panel.locator('.chip-score')
  await expect(score).toContainText('0 pts')
  const initial = await panel.locator('.chip-copy p').textContent()
  await button(page, 'Ask Chip for another suggestion').click()
  await expect(panel.locator('.chip-copy p')).not.toHaveText(initial!)
  await score.click()
  await expect(panel.getByText('3 more active days to silver')).toBeVisible()
  await expect(panel.locator('.chip-guide li')).toHaveCount(3)
  await openModule(page, 'Tasks')
  await page.getByLabel('New task', { exact: true }).fill('Read a chapter')
  await page.getByLabel('New task', { exact: true }).press('Enter')
  await button(page, 'Complete task').click()
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name: 'Home' }).click()
  await expect(score).toContainText('10 pts')
  await expect(score).toContainText('1 day')
  await page.reload()
  await expect(score).toContainText('10 pts')
  await expect(panel.locator('canvas')).toHaveCount(0)
  await expect(panel.locator('.chip-avatar svg')).toBeVisible()
  await fits(page)
})
