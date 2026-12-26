import { expect } from '@playwright/test'
import { add, button, fits, openModule, records, save, test } from './helpers'

test('locking a plan preserves the planned exercise when the actual workout changes', async ({
  workspace: page,
}) => {
  await openModule(page, 'Fitness')
  await button(page, 'Plan workout').click()
  const editor = page.getByRole('dialog')
  await editor.getByLabel('Title', { exact: true }).fill('Pull day')
  const muscle = editor.getByLabel('Muscle group')
  await muscle.selectOption({ label: 'Back' })
  await editor.getByLabel('Exercise 1', { exact: true }).fill('Lat pulldown')
  await save(editor)
  await button(page, 'Lock plan').click()
  await expect(button(page, 'Unlock plan')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Unlock plan')).toBeVisible()
  await button(page, 'Log actual').click()
  const exercise = editor.getByLabel('Exercise 1', { exact: true })
  const reps = editor.getByLabel('Reps 1', { exact: true })
  const weight = editor.getByLabel('Weight (kg) 1', { exact: true })
  await expect(exercise).toHaveValue('')
  await expect(reps).toHaveValue('')
  await expect(weight).toHaveValue('')
  await exercise.fill('Cable row')
  await reps.fill('11')
  await weight.fill('22.5')
  await save(editor)
  await page.reload()
  await expect(button(page, 'Unlock plan')).toBeVisible()
  const sessions = await records(page, 'workouts')
  expect(sessions.filter((entry) => entry.status === 'Completed')).toMatchObject([
    { sets: [{ exercise: 'Cable row', reps: 11, weight: 22.5, actual: true }] },
  ])
  await button(page, 'Unlock plan').click()
  await expect(button(page, 'Lock plan')).toBeVisible()
  await button(page, 'Edit plan').click()
  await expect(muscle).toHaveValue('Back')
  await expect(exercise).toHaveValue('Lat pulldown')
})

test('a timed workout keeps unsaved input on another set and can finish with a skipped set', async ({
  workspace: page,
}) => {
  await openModule(page, 'Fitness')
  await button(page, 'Plan workout').click()
  const editor = page.getByRole('dialog')
  await editor.getByLabel('Title', { exact: true }).fill('Push day')
  await editor.getByLabel('Muscle group').selectOption('Chest')
  await editor.getByLabel('Exercise 1', { exact: true }).fill('Push up')
  await button(editor, 'Add exercise').click()
  await editor.getByLabel('Exercise 2', { exact: true }).fill('Bench press')
  await save(editor)
  await button(page, 'Start workout').click()
  await page.getByLabel('Set 2 reps').fill('8')
  await page.getByLabel('Set 1 reps').fill('15')
  await button(page, 'Log set').first().click()
  await expect(button(page, 'Update set')).toBeVisible()
  await expect(page.getByLabel('Set 2 reps')).toHaveValue('8')
  await page.reload()
  await expect(button(page, 'Stop timer')).toBeVisible()
  await button(page, 'Finish workout').click()
  await save(editor)
  const sessions = await records(page, 'workouts')
  expect(sessions.filter((entry) => entry.status === 'Completed')).toMatchObject([
    {
      sets: [
        { reps: 15, actual: true },
        { exercise: 'Bench press', actual: false },
      ],
    },
  ])
  await expect(button(page, 'Stop timer')).toHaveCount(0)
})

test('a rest day persists without creating a performed workout', async ({ workspace: page }) => {
  await openModule(page, 'Fitness')
  await button(page, 'Rest day').click()
  await expect(button(page, 'Undo rest day')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Undo rest day')).toBeVisible()
  expect(await records(page, 'workouts')).toMatchObject([{ status: 'Planned', sets: [] }])
})

test('notes autosave updates a single note and preserves the folder on reload', async ({
  workspace: page,
}) => {
  await openModule(page, 'Notes')
  const title = 'Weekend ideas'
  const editor = await add(page, 'note', title)
  await editor.getByLabel('Folder').fill('Travel')
  const body = editor.locator('textarea')
  await body.fill('See the old fort')
  await expect(editor.getByText('Saved', { exact: true })).toBeVisible()
  const stored = await records(page, 'notes')
  expect(stored).toMatchObject([{ title, notes: 'See the old fort' }])
  await body.fill('See the old fort before sunset')
  await expect
    .poll(() => records(page, 'notes'))
    .toMatchObject([{ id: stored[0].id, title, notes: 'See the old fort before sunset' }])
  await page.reload()
  await button(page, 'Edit ' + title).click()
  await expect(editor.getByLabel('Folder')).toHaveValue('Travel')
  await expect(body).toHaveValue('See the old fort before sunset')
  await body.fill('Take the ferry back')
  await expect(editor.getByText('Saved', { exact: true })).toBeVisible()
  const autosaved = await records(page, 'notes')
  await save(editor)
  expect(await records(page, 'notes')).toEqual(autosaved)
})

test('BMI responds to height and weight, labels limits and does not log a meal', async ({
  workspace: page,
}) => {
  await openModule(page, 'Nutrition')
  await button(page, 'Calculators').click()
  await page.getByLabel('Height (cm)').fill('200')
  await page.getByLabel('Weight (kg)').fill('90')
  await expect(page.getByText(/22\.5\b/)).toBeVisible()
  await expect(page.getByText(/screening/i)).toBeVisible()
  await page.setViewportSize({ width: 320, height: 670 })
  await fits(page)
  await page.getByLabel('Weight (kg)').fill('80')
  await expect(page.getByText(/22\.5\b/)).toHaveCount(0)
  expect(await records(page, 'foods')).toEqual([])
})

test('manual wardrobe combines saved pieces without copying items or accepting a suggestion', async ({
  workspace: page,
}) => {
  await openModule(page, 'Wardrobe')
  for (const [title, kind] of [
    ['Striped tee', 'Top'],
    ['Chinos', 'Bottom'],
    ['Blue scarf', 'Accessory'],
  ]) {
    const editor = await add(page, 'garment', title)
    await editor.getByLabel('Garment type').selectOption({ label: kind })
    await save(editor)
  }
  const owned = await records(page, 'inventory')
  expect(owned).toHaveLength(3)
  expect(await records(page, 'outfits')).toHaveLength(0)
  await button(page, 'Build outfit').click()
  const editor = page.getByRole('dialog')
  await editor.getByRole('checkbox', { name: 'Striped tee' }).check()
  await editor.getByRole('checkbox', { name: 'Blue scarf' }).check()
  await save(editor)
  await page.reload()
  const outfits = await records(page, 'outfits')
  expect(outfits).toHaveLength(1)
  const expected = owned.filter((row) => row.title !== 'Chinos').map((row) => row.id)
  expect(outfits[0].pieces).toHaveLength(2)
  expect(outfits[0].pieces).toEqual(expect.arrayContaining(expected))
  expect(await records(page, 'inventory')).toEqual(owned)
})

test('wishlist separates currencies and links to the saved product without creating expenses', async ({
  workspace: page,
}) => {
  await openModule(page, 'Shopping')
  const url = 'https://shop.example.invalid/pencil'
  const pencil = await add(page, 'wish', 'Sketch pencil')
  await pencil.getByLabel('URL', { exact: true }).fill(url)
  await pencil.getByLabel('Target price').fill('45.25')
  await save(pencil)
  const notebook = await add(page, 'wish', 'Notebook')
  await notebook.getByLabel('Target price').fill('20.50')
  await save(notebook)
  const caseWish = await add(page, 'wish', 'Pencil case')
  await caseWish.getByLabel('Currency').selectOption('USD')
  await caseWish.getByLabel('Target price').fill('6.25')
  await save(caseWish)
  await button(page, 'Wishlist budget').click()
  const editor = page.getByRole('dialog')
  await editor.getByLabel('Budget amount').fill('80')
  await save(editor)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Open Product' })).toHaveAttribute('href', url)
  await expect(page.getByText(/65\.75/)).toBeVisible()
  await expect(page.getByText(/14\.25/)).toBeVisible()
  expect(await records(page, 'transactions')).toEqual([])
  expect(await records(page, 'budgets')).toEqual([])
})

test('a link-only wish is editable and a watch link keeps its original parameter order', async ({
  workspace: page,
}) => {
  await openModule(page, 'Shopping')
  await button(page, 'Add wish').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'More details').click()
  await dialog.getByLabel('URL', { exact: true }).fill('https://shop.example.invalid/blocked')
  await save(dialog)
  await expect(page.getByRole('link', { name: 'Open Product' })).toHaveAttribute(
    'href',
    'https://shop.example.invalid/blocked',
  )
  await openModule(page, 'Entertainment')
  await button(page, 'Add title').click()
  const url = 'https://watch.example.invalid/series?year=2021&title=North&type=Series'
  await dialog.getByLabel('URL', { exact: true }).fill(url)
  await button(dialog, 'Use shared details').click()
  await save(dialog)
  await expect(page.getByRole('link', { name: 'Open source' })).toHaveAttribute('href', url)
  expect(await records(page, 'shows')).toMatchObject([
    { title: 'North', category: 'Series', year: 2021, url },
  ])
})
test('private sizes, daily goals and reminder times survive edits to the same profile', async ({
  workspace: page,
}) => {
  const d = page.getByRole('dialog')
  await openModule(page, 'Wardrobe')
  await button(page, 'My sizes').click()
  await d.getByLabel('Top size').fill('XL')
  await save(d)
  await openModule(page, 'Nutrition')
  await button(page, 'Daily goals').click()
  await d.getByLabel('Water (ml)').fill('2200')
  await save(d)
  await button(page, 'Reminders').click()
  await d.getByLabel('Water daily').fill('10:15')
  await save(d)
  await page.reload()
  await expect(page.getByRole('progressbar', { name: 'Water (ml)' })).toHaveAttribute(
    'aria-valuemax',
    '2200',
  )
  await button(page, 'Reminders').click()
  await expect(d.getByLabel('Water daily')).toHaveValue('10:15')
  await page.keyboard.press('Escape')
  await openModule(page, 'Wardrobe')
  await button(page, 'My sizes').click()
  await expect(d.getByLabel('Top size')).toHaveValue('XL')
})

test('closing a note while autosave is pending keeps the final edit in one record', async ({
  workspace: page,
}) => {
  await openModule(page, 'Notes')
  const title = 'Tuesday log'
  const editor = await add(page, 'note', title)
  const body = editor.locator('textarea')
  let release!: () => void
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  const pending = page.waitForRequest(
    (request) =>
      request.url().endsWith('/api/local') &&
      request.method() === 'POST' &&
      request.postDataJSON()?.changes?.[0]?.notes === 'First line',
  )
  await page.route('**/api/local', async (route) => {
    const request = route.request()
    if (request.method() === 'POST' && request.postDataJSON()?.changes?.[0]?.notes === 'First line') {
      await hold
    }
    await route.fallback()
  })
  try {
    await body.fill('First line')
    await pending
    await body.fill('First line and one last thought')
    await page.keyboard.press('Escape')
    await expect(editor).toBeVisible()
  } finally {
    release()
  }
  await expect(editor).toBeHidden()
  await page.reload()
  expect(await records(page, 'notes')).toMatchObject([
    { title, notes: 'First line and one last thought' },
  ])
})
