import { expect } from '@playwright/test'
import { accessible, button, fits, openModule, records, test } from './helpers'

test('starting a saved routine keeps the original sets and starts rest after logging a set', async ({
  workspace: page,
}) => {
  await openModule(page, 'Fitness')
  await button(page, 'Create routine').click()
  const editor = page.getByRole('dialog', { name: 'Create routine' })
  const exercise = 'Bench Press (Barbell)'
  const title = 'Morning presses'
  const note = 'Use the rack by the window'
  await editor.getByLabel('Routine title').fill(title)
  await editor.getByLabel('Search exercises').fill('bench')
  await editor.getByLabel('All equipment').selectOption({ label: 'Barbell' })
  await editor.getByLabel('All muscles').selectOption({ label: 'Chest' })
  await expect(button(editor, 'Add Bench Press (Dumbbell)')).toHaveCount(0)
  await button(editor, 'Add ' + exercise).click()
  await editor.getByLabel('Rest timer 1').selectOption('180')
  await editor.getByLabel('Exercise note 1').fill(note)
  await editor.getByLabel('Weight (kg) 1').fill('22.5')
  await editor.getByLabel('Reps 1').fill('6')
  await button(editor, 'Add set').click()
  await editor.getByLabel('Weight (kg) 2').fill('20')
  await editor.getByLabel('Reps 2').fill('8')
  await accessible(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await fits(page)
  await button(editor, 'Save routine').click()
  await expect(editor).toBeHidden()
  await page.reload()
  await button(page, 'Edit ' + title).click()
  const reopened = page.getByRole('dialog')
  await expect(reopened.getByLabel('Exercise note 1')).toHaveValue(note)
  await expect(reopened.getByLabel('Rest timer 1')).toHaveValue('180')
  await expect(reopened.getByLabel('Reps 2')).toHaveValue('8')
  expect(await records(page, 'workouts')).toMatchObject([
    {
      title,
      status: 'Template',
      sets: [
        { exercise, weight: 22.5, reps: 6, note, rest: 180 },
        { exercise, weight: 20, reps: 8 },
      ],
    },
  ])
  await button(reopened, 'Cancel').click()
  await button(page, 'Start workout').click()
  const clock = page.getByLabel('Workout in progress', { exact: true })
  await expect(clock.getByRole('timer')).toBeVisible()
  await expect(clock).not.toContainText('Rest ·')
  await page.getByLabel('Set 1 reps').fill('5')
  await button(page, 'Log set').first().click()
  const remaining = async () => Number((await clock.textContent())?.match(/Rest · (\d+) s/)?.[1])
  await expect.poll(remaining).toBeGreaterThan(0)
  const start = await remaining()
  await expect.poll(remaining).toBeLessThan(start)
  await page.reload()
  await expect(clock).toContainText(/Rest · \d+ s/)
  await expect(page.getByLabel('Set 1 reps')).toHaveValue('5')
  const logs = await records(page, 'workouts')
  expect(logs).toHaveLength(2)
  expect(logs.find((row) => row.status === 'Template')?.sets).toMatchObject([
    { reps: 6, rest: 180 },
    { reps: 8 },
  ])
  expect(logs.find((row) => row.status === 'Active')?.sets).toMatchObject([
    { reps: 5, actual: true },
    { reps: 8, actual: false },
  ])
  await fits(page)
})

test('the exercise demonstration plays on demand, pauses and supports keyboard scrubbing', async ({
  workspace: page,
}) => {
  await openModule(page, 'Fitness')
  await button(page, 'Exercise library').click()
  await page.getByRole('button', { name: /^Watch Burpee Full Body$/i }).press('Enter')
  const demo = page.getByRole('group', { name: 'Burpee demonstration' })
  const play = button(demo, 'Play demonstration')
  const position = demo.getByRole('slider', { name: 'Demonstration position' })
  await expect(play).toBeVisible()
  const start = await position.inputValue()
  await play.press('Enter')
  await expect.poll(() => position.inputValue()).not.toBe(start)
  await button(demo, 'Pause demonstration').press('Enter')
  await expect(play).toBeVisible()
  await position.press('Home')
  await expect(position).toHaveValue('0')
  await position.press('ArrowRight')
  await expect(position).not.toHaveValue('0')
  await page.setViewportSize({ width: 320, height: 670 })
  await fits(page)
  await accessible(page)
  expect(await records(page, 'workouts')).toEqual([])
})
