import { expect } from '@playwright/test'
import { accessible, add, button, fits, openModule, records, save, signup, test } from './helpers'

test('non-blue colour roles reverse and persist, while Ocean & Ice stays unchanged', async ({
  workspace: page,
}) => {
  test.setTimeout(120000)
  await openModule(page, 'Settings')
  const picker = page.getByRole('group', { name: 'Colour palette' })
  const original = picker.getByRole('radio', { name: 'Ocean & Ice' })
  const root = page.locator('html')
  const appearance = page.locator('section').filter({ has: picker })
  const pairs = [
    ['Burgundy & Ivory', 'rgb(121, 13, 43)', 'rgb(255, 244, 221)'],
    ['Pine & Linen', 'rgb(18, 76, 56)', 'rgb(245, 239, 220)'],
    ['Plum & Lilac', 'rgb(81, 34, 87)', 'rgb(244, 234, 255)'],
    ['Espresso & Honey', 'rgb(84, 43, 26)', 'rgb(255, 223, 158)'],
    ['Teal & Pearl', 'rgb(0, 84, 92)', 'rgb(229, 250, 246)'],
    ['Monochrome', 'rgb(39, 39, 39)', 'rgb(237, 237, 237)'],
  ] as const
  await expect(original).toBeChecked()
  await expect(root).toHaveCSS('background-color', 'rgb(245, 249, 255)')
  await expect(root).toHaveCSS('accent-color', 'rgb(19, 79, 195)')
  await original.press('ArrowRight')
  for (const [name, deep, pale] of pairs) {
    const option = picker.getByRole('radio', { name })
    await option.check()
    await expect(root).toHaveCSS('background-color', deep)
    await expect(root).toHaveCSS('accent-color', pale)
    await expect(root).toHaveCSS('color-scheme', 'dark')
    await expect(button(appearance, 'Switch to light mode')).toBeVisible()
    await accessible(page)
    await button(appearance, 'Switch to light mode').click()
    await page.reload()
    await expect(option).toBeChecked()
    await expect(root).toHaveCSS('background-color', pale)
    await expect(root).toHaveCSS('accent-color', deep)
    await expect(root).toHaveCSS('color-scheme', 'light')
    await expect(button(appearance, 'Switch to dark mode')).toBeVisible()
    await page.setViewportSize({ width: 320, height: 740 })
    await fits(page)
    await accessible(page)
    await button(appearance, 'Switch to dark mode').click()
    await expect(root).toHaveCSS('background-color', deep)
    await expect(root).toHaveCSS('accent-color', pale)
    await page.setViewportSize({ width: 1280, height: 800 })
  }
  await original.check()
  await expect(root).toHaveCSS('background-color', 'rgb(245, 249, 255)')
  await expect(root).toHaveCSS('accent-color', 'rgb(19, 79, 195)')
  await button(appearance, 'Switch to dark mode').click()
  await expect(root).toHaveCSS('background-color', 'rgb(7, 15, 32)')
  await expect(root).toHaveCSS('accent-color', 'rgb(132, 201, 255)')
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
