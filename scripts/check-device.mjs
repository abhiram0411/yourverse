import { executablePath } from './chromium.ts'
// Verify the exact browser-only build, including its CSP and production OCR assets.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const csp = readFileSync('dist/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1]
if (process.env.VITE_BROWSER_OPTION !== 'true') assert(!csp.includes('supabase.co'))
const server = await preview({
  preview: {
    host: '127.0.0.1',
    port: 4182,
    strictPort: true,
    headers: { 'Content-Security-Policy': csp },
  },
})
const browser = await chromium.launch({
  executablePath,
})
try {
  const origin = 'http://127.0.0.1:4182'
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1366, height: 850 } })
  const errors = []
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 220))
  })
  page.on('request', (req) => {
    if (req.method() !== 'GET' || (/^https?:/.test(req.url()) && !req.url().startsWith(origin + '/')))
      errors.push('Unexpected ' + req.method() + ' ' + new URL(req.url()).pathname)
  })
  page.on('response', (r) => {
    if (!r.ok()) errors.push('HTTP ' + r.status() + ' ' + new URL(r.url()).pathname)
  })
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = async (name) => btn(name).click()
  const dialog = page.getByRole('dialog')
  const title = dialog.getByLabel('Title', { exact: true })
  const enter = async () => {
    await click('Get started')
    await click('Use this browser')
  }
  const save = async () => {
    await click('Save')
    await dialog.waitFor({ state: 'hidden' })
  }
  const module = async (name) =>
    page
      .getByRole('navigation', { name: 'Workspace' })
      .getByRole('button', { name, exact: true })
      .click()
  await page.goto(origin)
  await enter()
  await click('Skip for now')
  await click('Add task')
  await title.fill('Collect parcel')
  await save()
  await page.reload()
  await page.getByText('Collect parcel', { exact: true }).waitFor()
  await click('Capture')
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 840
    c.height = 220
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 840, 220)
    ctx.fillStyle = 'black'
    ctx.font = 'bold 72px sans-serif'
    ctx.fillText('MOVIE NIGHT', 60, 130)
    return c.toDataURL().split(',')[1]
  })
  await dialog
    .getByLabel('Photo', { exact: true })
    .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await click('More details')
  await click('Read text on device')
  const recognized = await dialog.getByLabel('Recognized text').inputValue({ timeout: 22000 })
  assert.match(recognized, /movie night/i)
  await title.fill('Cinema')
  await save()
  await module('Shopping')
  await click('Add wish')
  await click('More details')
  await title.fill('Green tote')
  await dialog.getByLabel('URL', { exact: true }).fill('https://example.invalid/tote')
  await save()
  await click('Purchase')
  await dialog.getByLabel('Actual cost').fill('245.05')
  await click('Confirm purchase')
  await dialog.waitFor({ state: 'hidden' })
  await click('Close workspace')
  await enter()
  for (const name of ['Finance', 'Shopping']) {
    await module(name)
    await page.getByText('Green tote', { exact: true }).waitFor()
  }
  await module('Settings')
  const pending = page.waitForEvent('download')
  await click('Export data')
  const file = await pending
  const payload = JSON.parse(readFileSync(await file.path(), 'utf8'))
  await file.delete()
  assert.equal(Object.keys(payload.photos).length, 1)
  assert.equal(payload.records.filter((r) => r.kind === 'transactions').length, 1)
  await click('Clear browser data')
  await dialog.getByLabel('Type DELETE to confirm').fill('DELETE')
  await click('Permanently clear workspace')
  await page.setViewportSize({ width: 360, height: 750 })
  await enter()
  await click('Skip for now')
  await click('Modules')
  await click('Supermemory')
  await page.getByText(/No entries yet/).waitFor()
  assert.equal(await page.getByText('Cinema').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Browser edition passed. Reload, OCR, linked purchase, close/reopen, photo export, erase and mobile drawer. No external calls or writes over the network.',
  )
} finally {
  await browser.close()
  await server.close()
}
