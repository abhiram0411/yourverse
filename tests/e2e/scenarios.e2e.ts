import { expect } from '@playwright/test'
import { test, button, openModule, add, save, records } from './helpers'

test('water, supplement and budget records stay independent across reloads', async ({
  workspace: page,
}) => {
  await openModule(page, 'Nutrition')
  const dialog = page.getByRole('dialog')
  await button(page, 'Water or supplement').click()
  await dialog.getByLabel('Volume (ml)').fill('350')
  await save(dialog)
  await button(page, 'Water or supplement').click()
  await dialog.getByLabel('Type', { exact: false }).selectOption({ label: 'Supplement' })
  await dialog.getByLabel('Title', { exact: true }).fill('Vitamin log')
  await dialog.getByLabel('Dose').fill('One serving')
  await save(dialog)
  await page.reload()
  expect(await records(page, 'drinks')).toMatchObject([
    { category: 'Supplement', dose: 'One serving' },
    { category: 'Water', quantity: 350 },
  ])
  await openModule(page, 'Finance')
  await button(page, 'Add budget').click()
  await dialog.getByLabel('Amount').fill('100')
  await save(dialog)
  await add(page, 'expense', 'Lunch')
  await dialog.getByLabel('Amount').fill('20.25')
  await save(dialog)
  await expect(page.getByText(/79\.75/)).toBeVisible()
  await button(page, 'Search').click()
  await dialog.getByLabel('Search your workspace').fill('How much did I spend?')
  await expect(dialog.getByRole('status')).toContainText('20.25')
})
test('a completed daily task creates one next occurrence and preserves the original', async ({
  workspace: page,
}) => {
  await openModule(page, 'Tasks')
  const d = await add(page, 'task', 'Water the plants')
  await d.locator('summary', { hasText: 'Schedule and details' }).click()
  await d.getByLabel('Due date').fill('2026-12-31')
  await d.getByLabel('Repeat').selectOption('Daily')
  await save(d)
  await button(page, 'Complete task').click()
  await expect(button(page, 'Reopen task')).toBeVisible()
  const rows = await records(page, 'tasks')
  expect(rows).toHaveLength(2)
  const next = rows.find((t) => !t.done)
  expect(next?.day).toBe('2027-01-01')
  expect(next?.parent).toBe(rows.find((t) => t.done)?.id)
})
test('local structured shopping import previews title and price without loading remote images', async ({
  workspace: page,
}) => {
  await openModule(page, 'Shopping')
  await button(page, 'Add wish').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'More details').click()
  await dialog.getByText('Import product details').click()
  const data = {
    '@type': 'Product',
    name: 'Sketch pad',
    url: 'https://shop.example/pad',
    image: 'https://shop.example/pad.png',
    offers: { priceCurrency: 'INR', price: '21.25' },
  }
  await dialog
    .getByLabel('Product JSON')
    .setInputFiles({
      name: 'product.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue('Sketch pad')
  await expect(dialog.getByLabel('Target price')).toHaveValue('21.25')
  expect(await records(page, 'wishes')).toHaveLength(0)
  await save(dialog)
  expect(await records(page, 'wishes')).toMatchObject([{ title: 'Sketch pad', price: 2125 }])
})
