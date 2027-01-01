import { expect } from '@playwright/test'
import { add, authenticate, button, openModule, records, save, signup, test } from './helpers'

test('notes stay literal, persist after logout and stay private on a shared browser', async ({
  page,
}) => {
  const user = await signup(page)
  await openModule(page, 'Notes')
  const title = 'Owner only <b>letter</b>'
  await save(await add(page, 'note', title))
  const note = page.getByText(title, { exact: true })
  await expect(note).toBeVisible()
  await page.reload()
  await expect(note).toBeVisible()

  await button(page, 'Sign out').click()
  await expect(button(page, 'Get started').first()).toBeVisible()
  await page.goto('/app/notes')
  await expect(button(page, 'Get started').first()).toBeVisible()
  await expect(note).toHaveCount(0)
  await signup(page)
  await openModule(page, 'Notes')
  await expect(button(page, 'Add note').first()).toBeVisible()
  await expect(note).toHaveCount(0)
  const data = await page.request.get('/api/local')
  expect(data.ok()).toBeTruthy()
  expect(await data.text()).not.toContain(title)

  await button(page, 'Sign out').click()
  await expect(button(page, 'Get started').first()).toBeVisible()
  await authenticate(page, user, false)
  await openModule(page, 'Notes')
  await expect(note).toBeVisible()
})

test('a due task is shared by Home, Calendar, Tasks and old Planner bookmarks', async ({
  workspace: page,
}) => {
  const title = 'Return library books'
  await openModule(page, 'Tasks')
  const dialog = await add(page, 'task', title)
  const date = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'))
  await expect(dialog.getByLabel('Due date')).toBeHidden()
  await dialog.locator('summary', { hasText: 'Schedule and details' }).click()
  await dialog.getByLabel('Due date').fill(date)
  await save(dialog)
  const task = page.getByText(title, { exact: true })
  await expect(task).toBeVisible()
  const reminder = page.getByRole('status').filter({ hasText: title })
  await button(reminder, 'Open reminder').click()
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue(title)
  await button(dialog, 'Cancel').click()
  await button(reminder, 'Dismiss reminder').click()
  await expect(reminder).toBeHidden()
  expect(await records(page, 'tasks')).toMatchObject([{ title }])
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  await button(nav, 'Home').click()
  await expect(task.first()).toBeVisible()
  await button(nav, 'Calendar').click()
  await expect(task.first()).toBeVisible()
  await page.reload()
  await expect(task.first()).toBeVisible()
  await button(nav, 'Tasks').click()
  await expect(page).toHaveURL('/app/tasks')
  await expect(task).toHaveCount(1)
  await page.goto('/app/planner')
  await expect(page.getByRole('heading', { name: 'Tasks', exact: true, level: 1 })).toBeVisible()
  await expect(button(nav, 'Tasks')).toHaveAttribute('aria-current', 'page')
  await expect(task).toHaveCount(1)
  expect(await records(page, 'tasks')).toMatchObject([{ title }])
})

test('a reminder on a saved note survives reload and can be removed without touching the note', async ({
  workspace: page,
}) => {
  await openModule(page, 'Notes')
  const title = 'Check the reserved books'
  await save(await add(page, 'note', title))
  const card = page.getByRole('article').filter({ hasText: title })
  const remind = button(card, 'Remind me')
  const dialog = page.getByRole('dialog', { name: 'Remind me' })
  const when = dialog.getByLabel('Reminder time')
  await remind.press('Enter')
  await when.fill('2020-01-01T12:00')
  await button(dialog, 'Save reminder').click()
  await expect(dialog.getByRole('alert')).toContainText(/future/)
  const future = await page.evaluate(() => {
    const date = new Date()
    date.setDate(date.getDate() + 2)
    return date.toLocaleDateString('sv-SE') + 'T14:30'
  })
  await when.fill(future)
  await button(dialog, 'Save reminder').click()
  await expect(dialog).toBeHidden()
  await page.reload()
  await remind.click()
  await expect(when).toHaveValue(future)
  await button(dialog, 'Remove reminder').click()
  await expect(dialog).toBeHidden()
  await page.reload()
  await remind.click()
  await expect(when).toBeVisible()
  await expect(button(dialog, 'Remove reminder')).toHaveCount(0)
  expect(await records(page, 'notes')).toMatchObject([{ title }])
})

test('a screenshot and its reason move from Supermemory to Entertainment and stay searchable', async ({
  workspace: page,
}) => {
  const title = 'Movie night'
  const reason = 'Recommended by my book club'
  await button(page, 'Capture').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'More details').click()
  await dialog.getByLabel('Title', { exact: true }).fill(title)
  await dialog.getByLabel('Why I saved this').fill(reason)
  const shot = await page.screenshot({ type: 'png' })
  await dialog
    .getByLabel('Photo', { exact: true })
    .setInputFiles({ name: 'film.png', mimeType: 'image/png', buffer: shot })
  await expect(button(dialog, 'Read text on device')).toBeVisible()
  await save(dialog)
  await openModule(page, 'Supermemory')
  await button(page, 'Archive').click()
  await button(page, 'Archived').click()
  await expect(button(page, 'Restore')).toBeVisible()
  await button(page, 'Organize').click()
  await dialog.getByLabel('Destination').selectOption({ label: 'Entertainment' })
  await button(dialog, 'Continue').click()
  await save(dialog)
  await openModule(page, 'Entertainment')
  await expect(page.getByText(title, { exact: true })).toBeVisible()
  await page.keyboard.press('Control+k')
  await dialog.getByLabel('Search your workspace').fill(reason)
  await expect(dialog.getByText(title, { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  expect(await records(page, 'shows')).toMatchObject([
    { title, reason, photo: expect.stringMatching(/^[a-f0-9]{64}$/) },
  ])
  expect((await records(page, 'shows'))[0].tags || '').not.toContain('archive')
  expect(await records(page, 'captures')).toHaveLength(0)
})

test('a disabled module can be restored and its data exported', async ({ workspace: page }) => {
  const title = 'Botanical garden'
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  await button(nav, 'Supermemory').click()
  await expect(page).toHaveURL('/app/collections')
  const discovery = await add(page, 'discovery', title)
  await discovery.getByLabel('Why I saved this').fill('Spring walk')
  await save(discovery)
  await openModule(page, 'Settings')
  const edit = button(page, 'Edit profile')
  const dialog = page.getByRole('dialog')
  await edit.click()
  await expect(dialog.getByRole('checkbox', { name: 'Inventory' })).toHaveCount(0)
  const moduleToggle = dialog.getByRole('checkbox', { name: 'Supermemory', exact: true })
  await moduleToggle.uncheck()
  await save(dialog)
  await expect(button(nav, 'Supermemory')).toHaveCount(0)
  await page.reload()
  await expect(edit).toBeVisible()
  await expect(button(nav, 'Supermemory')).toHaveCount(0)
  const download = page.waitForEvent('download')
  await button(page, 'Export data').click()
  const file = await download
  const stream = await file.createReadStream()
  let data = ''
  for await (const chunk of stream) data += chunk.toString('utf8')
  await file.delete()
  expect(data).toContain(title)
  expect(data).toContain('Spring walk')
  await button(page, 'Capture').click()
  await button(dialog, 'Open saved captures in Supermemory').click()
  await expect(page.getByText(title, { exact: true })).toBeVisible()
  await openModule(page, 'Settings')
  expect(data).not.toMatch(/password|access_token|refresh_token|vyra_session/i)
  await edit.click()
  await moduleToggle.check()
  await save(dialog)
  await button(nav, 'Supermemory').click()
  await expect(page.getByText(title, { exact: true })).toBeVisible()
})

test('Supermemory shows existing notes and links without importing copies', async ({
  workspace: page,
}) => {
  await openModule(page, 'Notes')
  await save(await add(page, 'note', 'Ferry route'))
  const notes = await records(page, 'notes')
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  await button(nav, 'Supermemory').click()
  const main = page.getByRole('main')
  await expect(main.getByText('Ferry route', { exact: true })).toBeVisible()
  await button(main, 'Link').click()
  const editor = page.getByRole('dialog')
  await editor.getByLabel('Title', { exact: true }).fill('Ferry timetable')
  await editor.getByLabel('URL', { exact: true }).fill('https://trip.example.invalid/timetable')
  await save(editor)
  await page.reload()
  await expect(main.getByText('Ferry timetable', { exact: true })).toBeVisible()
  await button(main, 'Notes').click()
  await expect(main.getByText('Ferry timetable', { exact: true })).toBeHidden()
  await expect(main.getByText('Ferry route', { exact: true })).toBeVisible()
  expect(await records(page, 'notes')).toEqual(notes)
  expect(await records(page, 'discoveries')).toMatchObject([{ title: 'Ferry timetable' }])
})

test('Supermemory saves a pasted chat with its first line as the title', async ({ workspace: page }) => {
  await button(page.getByRole('navigation', { name: 'Workspace' }), 'Supermemory').click()
  await button(page.getByRole('main'), 'Chat').click()
  const editor = page.getByRole('dialog')
  const notes = 'Saturday plans\nMeet at the ferry terminal.'
  await editor.getByLabel('Chat text').fill(notes)
  await save(editor)
  await page.reload()
  await expect(page.getByRole('main').getByText('Saturday plans', { exact: true })).toBeVisible()
  expect(await records(page, 'discoveries')).toMatchObject([
    { title: 'Saturday plans', category: 'Chat', notes },
  ])
})

test('successful sign-out clears the old workspace when the next read goes offline', async ({
  workspace: page,
}) => {
  await openModule(page, 'Notes')
  const title = 'Private draft'
  await save(await add(page, 'note', title))
  const note = page.getByText(title, { exact: true })
  await expect(note).toBeVisible()
  await page.route('**/api/local', (route) =>
    route.request().method() === 'GET' ? route.abort() : route.fallback(),
  )
  const end = page.waitForResponse(
    (response) => response.url().endsWith('/api/local') && response.request().method() === 'POST',
  )
  await button(page, 'Sign out').click()
  expect((await end).ok()).toBe(true)
  await expect(button(page, 'Sign out')).toHaveCount(0)
  await expect(note).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Workspace' })).toHaveCount(0)
})
