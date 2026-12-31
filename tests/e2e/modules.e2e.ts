import { expect } from '@playwright/test'
import { add, button, openModule, fits, records, save, test } from './helpers'

test('every workspace section exposes progress, including undated tasks', async ({
  workspace: page,
}) => {
  await expect(page.getByRole('heading', { name: 'Your week' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  for (const name of [
    'Inbox',
    'Calendar',
    'Notes',
    'Fitness',
    'Nutrition',
    'Wardrobe',
    'Shopping',
    'Finance',
    'Entertainment',
    'Supermemory',
    'Tasks',
  ]) {
    await button(nav, name).click()
    await expect(page.getByRole('region', { name: name + ' trends', exact: true })).toBeVisible()
  }
  const week = page.getByRole('region', { name: 'Weekly plan' })
  await expect(week).toBeHidden()
  await page.locator('summary', { hasText: 'Plan the week' }).click()
  await expect(week).toBeVisible()
  const quick = page.getByLabel('New task', { exact: true })
  await quick.fill('Replace the filter')
  await quick.press('Enter')
  const progress = page.getByRole('region', { name: 'Tasks trends' })
  await expect(progress).toContainText('0 done this week')
  await button(page, 'Complete task').click()
  await expect(progress).toContainText('1 done this week')
  await progress.locator('summary').click()
  const today = progress.getByRole('button', { name: / · 1$/ })
  await today.press('Enter')
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  await button(progress, 'Previous seven days').click()
  await expect(progress).toContainText('0 done this week')
  await button(progress, 'Next seven days').click()
  await expect(progress).toContainText('1 done this week')
  await openModule(page, 'Settings')
  await expect(
    page.getByRole('group', { name: 'Settings trends' }).getByRole('progressbar'),
  ).toHaveCount(2)
})

test('manual wish survives unavailable metadata and creates only one linked expense', async ({
  workspace: page,
}) => {
  const title = 'Green tote'
  const url = 'https://shop.example.invalid/tote'
  await openModule(page, 'Shopping')
  const dialog = await add(page, 'wish', title)
  await dialog.getByLabel('URL', { exact: true }).fill(url)
  await save(dialog)
  await expect(page.getByText(title, { exact: true })).toBeVisible()
  expect(await records(page, 'transactions')).toHaveLength(0)
  await button(page, 'Purchase').click()
  await dialog.getByLabel('Actual cost').fill('245.05')
  await expect(dialog.getByLabel('Create expense')).toBeChecked()
  await expect(dialog.getByLabel('Add to inventory')).toHaveCount(0)
  await button(dialog, 'Confirm purchase').click()
  await expect(dialog).toBeHidden()
  await page.reload()
  await expect(page.getByRole('article').getByText('Purchased', { exact: true })).toBeVisible()
  const wishes = await records(page, 'wishes')
  expect(wishes).toMatchObject([{ title, url, status: 'Purchased' }])
  expect(await records(page, 'transactions')).toMatchObject([
    { wish: wishes[0].id, amount: 24505, status: 'Expense' },
  ])
  expect(await records(page, 'inventory')).toEqual([])
  await openModule(page, 'Finance')
  await expect(page.getByText(title, { exact: true })).toBeVisible()
})

test('a shared product can move in and out of the cart without a purchase', async ({
  workspace: page,
}) => {
  const url = 'https://shop.example.invalid/book?title=Sketchbook&price=125.75&currency=INR'
  await openModule(page, 'Shopping')
  await page.getByLabel('Product link').fill(url)
  await button(page, 'Review for cart').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue('Sketchbook')
  await expect(dialog.getByLabel('Target price')).toHaveValue('125.75')
  expect(await records(page, 'wishes')).toEqual([])
  await save(dialog)
  const wish = await records(page, 'wishes')
  expect(wish).toMatchObject([{ title: 'Sketchbook', price: 12575, currency: 'INR' }])
  await expect(button(page, 'Remove from cart')).toBeVisible()
  await page.reload()
  await button(page, 'Cart').click()
  await expect(page.getByText('Sketchbook', { exact: true })).toBeVisible()
  await button(page, 'Remove from cart').click()
  await expect(button(page, 'Remove from cart')).toHaveCount(0)
  await button(page, 'All').click()
  await expect(button(page, 'Add to cart')).toBeVisible()
  await page.reload()
  await button(page, 'Add to cart').click()
  await expect(button(page, 'Remove from cart')).toBeVisible()
  expect(await records(page, 'wishes')).toMatchObject([
    { id: wish[0].id, title: 'Sketchbook', price: 12575 },
  ])
  expect(await records(page, 'transactions')).toEqual([])
  expect(await records(page, 'inventory')).toEqual([])
})

test('three independent sets persist and reload in the workout editor', async ({ workspace: page }) => {
  await openModule(page, 'Fitness')
  const dialog = await add(page, 'workout', 'Morning routine')
  const sets = [10, 9, 8].map((reps, i) => ({ exercise: 'Bench press', reps, weight: 10 + i }))
  await dialog.getByLabel('Exercise 1', { exact: true }).fill(sets[0].exercise)
  for (const [i, set] of sets.entries()) {
    if (i > 0) await button(dialog, 'Add set').click()
    await dialog.getByLabel('Reps ' + (i + 1), { exact: true }).fill(String(set.reps))
    await dialog.getByLabel('Weight (kg) ' + (i + 1), { exact: true }).fill(String(set.weight))
  }
  await save(dialog)
  await page.reload()
  await expect(page.getByText('Morning routine', { exact: true })).toBeVisible()
  expect(await records(page, 'workouts')).toMatchObject([{ sets }])
  await button(page, 'Start timer').click()
  await button(page, 'Stop timer').click()
  await button(page, 'Resume timer').click()
  await expect(button(page, 'Stop timer')).toBeVisible()
  await button(page, 'Finish workout').click()
  await save(dialog)
  await expect(button(page, 'Stop timer')).toHaveCount(0)
  await expect(page.locator('article').getByText('Completed', { exact: true })).toBeVisible()
  const followup = await add(page, 'workout', 'Next session')
  await followup.getByLabel('Exercise 1', { exact: true }).fill(sets[0].exercise)
  await expect(followup.getByText(/Previous · 10 × 10 kg/)).toBeVisible()
  await button(followup, 'Cancel').click()
  expect(await records(page, 'workouts')).toMatchObject([{ status: 'Completed', sets }])
})

test('food search previews a portion and charts use only saved meal records', async ({
  workspace: page,
}) => {
  await openModule(page, 'Nutrition')
  await page.getByLabel('Search foods and meals').fill('banana')
  await page.getByRole('button', { name: /Bananas, raw/i }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Quantity')).toHaveValue('100')
  await dialog.getByLabel('Quantity').fill('150')
  await expect(dialog.getByLabel('Portion totals')).toContainText('133.5 kcal · 1.7 g protein')
  expect(await records(page, 'foods')).toEqual([])
  await save(dialog)
  await page.reload()
  const meals = await records(page, 'foods')
  expect(meals).toMatchObject([{ status: 'Consumed', basis: '100 g', quantity: 150 }])
  const chart = page.getByRole('region', { name: 'Nutrition trends' })
  expect(meals[0].calories).toBe(89)
  await page.setViewportSize({ width: 390, height: 844 })
  for (const range of ['Monthly', 'Weekly']) {
    const toggle = button(chart, range)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(chart.locator('output')).toContainText('133.5 kcal')
    const bars = chart.getByRole('group', { name: 'Daily calories' }).getByRole('button')
    if (range === 'Monthly') expect(await bars.count()).toBeGreaterThanOrEqual(28)
    else await expect(bars).toHaveCount(7)
    await fits(page)
  }
  await chart.getByLabel('Chart metric').selectOption('protein')
  await expect(chart.locator('output')).toContainText('1.7 g')
  expect(await records(page, 'foods')).toEqual(meals)
})

test('an expense preset records once and updates the selected day in cash flow', async ({
  workspace: page,
}) => {
  await openModule(page, 'Finance')
  const input = page.getByLabel('Expense amount')
  await button(page, 'Travel').click()
  await input.fill('81.25')
  await button(page, 'Save expense').click()
  await expect(input).toHaveValue('')
  await page.reload()
  const chart = page.getByRole('region', { name: 'Finance trends' })
  await expect(chart.locator('output')).toContainText('81.25')
  await button(chart, 'Weekly').click()
  await expect(chart.locator('output')).toContainText('81.25')
  expect(await records(page, 'transactions')).toMatchObject([
    { category: 'Travel', amount: 8125, status: 'Expense' },
  ])
})

test('per-100 g serving scales protein and preserves unknown fibre', async ({ workspace: page }) => {
  await openModule(page, 'Nutrition')
  const dialog = await add(page, 'food', 'Cooked pulses')
  await dialog.getByLabel('Basis').selectOption({ label: '100 g' })
  await dialog.getByLabel('Protein (g)').fill('10')
  await save(dialog)
  await button(page, 'Log meal').click()
  await dialog.getByLabel('Quantity').fill('150')
  await save(dialog)
  await page.reload()
  await expect(page.getByText(/15\s*g\b/).first()).toBeVisible()
  const meals = await records(page, 'foods')
  expect(meals.filter((row) => row.status === 'Reusable')).toHaveLength(1)
  const consumed = meals.filter((row) => row.status === 'Consumed')
  expect(consumed).toMatchObject([{ basis: '100 g', protein: 10, quantity: 150 }])
  expect(consumed[0].fibre).toBeUndefined()
  await expect(page.getByText('fibre', { exact: true }).locator('..')).toContainText('unknown')
  await button(page, 'Reusable').click()
  await button(page, 'Edit Cooked pulses').click()
  await dialog.getByLabel('Protein (g)').fill('5')
  await save(dialog)
  await expect(page.getByText(/15\s*g\b/).first()).toBeVisible()
})

test('a reusable departure checklist starts with unchecked items', async ({ workspace: page }) => {
  await openModule(page, 'Tasks')
  const dialog = await add(page, 'checklist', 'Before work')
  await dialog.getByLabel('Checklist items').fill('Keys\nWater bottle')
  await save(dialog)
  await expect(page.getByText('Before work', { exact: true })).toBeVisible()
  expect(await records(page, 'checklists')).toMatchObject([
    {
      items: [
        { text: 'Keys', done: false },
        { text: 'Water bottle', done: false },
      ],
    },
  ])
  await button(page, 'Start checklist').click()
  const key = page.getByRole('checkbox', { name: 'Keys' })
  await key.check()
  await expect(key).toBeChecked()
  const rows = await records(page, 'checklists')
  const template = rows.find((r) => !r.template)
  expect(template).toMatchObject({ items: [{ done: false }, { done: false }] })
  expect(rows.find((r) => r.template)).toMatchObject({
    template: template?.id,
    items: [{ done: true }, { done: false }],
  })
})

test('wardrobe photos and garment details share one owned item', async ({ workspace: page }) => {
  await openModule(page, 'Wardrobe')
  const title = 'Patterned cotton tee'
  const dialog = await add(page, 'garment', title)
  await dialog.getByLabel('Garment type').selectOption({ label: 'Top' })
  await expect(dialog.locator('input[capture="environment"]')).toHaveAccessibleName('Take a photo')
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const c = canvas.getContext('2d')!
    c.fillStyle = 'white'
    c.fillRect(0, 0, 160, 160)
    c.fillStyle = 'navy'
    c.fillRect(15, 20, 130, 40)
    c.fillRect(40, 20, 80, 120)
    return canvas.toDataURL().split(',')[1]
  })
  await dialog.getByLabel('Photo', { exact: true }).setInputFiles({
    name: 'tee.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64'),
  })
  await expect(dialog.getByText(/Review edges/)).toBeVisible()
  await button(dialog, 'Remove background').click()
  await expect(dialog.getByText(/Review edges/)).toBeVisible()
  await button(dialog, 'Erase').click()
  const canvas = dialog.locator('canvas:visible')
  const alpha = (x: number) =>
    canvas.evaluate(
      (c, x) => (c as HTMLCanvasElement).getContext('2d')!.getImageData(x, 80, 1, 1).data[3],
      x,
    )
  expect(await alpha(0)).toBe(0)
  expect(await alpha(80)).toBe(255)
  await canvas.click()
  expect(await alpha(80)).toBe(0)
  await button(dialog, 'Restore').click()
  await canvas.click()
  expect(await alpha(80)).toBe(255)
  const download = page.waitForEvent('download')
  await button(dialog, 'Download PNG').click()
  const png = await download
  expect(png.suggestedFilename()).toBe('yourverse-garment.png')
  const stream = await png.createReadStream()
  const bytes: Buffer[] = []
  for await (const chunk of stream) bytes.push(chunk)
  expect(Buffer.concat(bytes).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  await png.delete()
  await fits(page)
  await save(dialog)
  await page.reload()
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible()
  await expect(page.locator('.garment-photos img').first()).toHaveAttribute(
    'src',
    /^data:image\/png;base64,/,
  )
  await expect(button(page, 'View in 3D')).toHaveCount(0)
  expect(await records(page, 'inventory')).toMatchObject([
    { title, garment: 'Top', photo: expect.stringMatching(/^[a-f0-9]{64}$/) },
  ])
  const bottom = await add(page, 'garment', 'Blue jeans')
  await bottom.getByLabel('Garment type').selectOption({ label: 'Bottom' })
  await save(bottom)
  await button(page, 'Save outfit').click()
  await save(dialog)
  const owned = await records(page, 'inventory')
  const outfits = await records(page, 'outfits')
  expect(outfits).toHaveLength(1)
  expect(outfits[0].pieces).toEqual(expect.arrayContaining(owned.map((r) => r.id)))
  await button(page, 'Edit Blue jeans').click()
  await dialog.getByLabel('Availability').selectOption({ label: 'Laundry' })
  await save(dialog)
  await expect(button(page, 'Save outfit')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: title + ' + Blue jeans' })).toBeVisible()
  const items = await records(page, 'inventory')
  expect(items.filter((item) => item.title === title)).toHaveLength(1)
})
