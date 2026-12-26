import { expect } from '@playwright/test'
import { button, test, save } from './helpers'
test('on-device OCR reads an image before uploading, with editable results', async ({
  workspace: page,
}) => {
  const encoded = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 840
    c.height = 220
    const context = c.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, c.width, c.height)
    context.fillStyle = 'black'
    context.font = 'bold 72px sans-serif'
    context.fillText('MOVIE NIGHT', 60, 130)
    return c.toDataURL().split(',')[1]
  })
  let uploads = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/api/local') && request.postDataJSON()?.action === 'upload') uploads++
  })
  await button(page, 'Capture').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'More details').click()
  await dialog
    .getByLabel('Photo', { exact: true })
    .setInputFiles({
      name: 'capture.png',
      mimeType: 'image/png',
      buffer: Buffer.from(encoded, 'base64'),
    })
  await button(dialog, 'Read text on device').click()
  await expect(dialog.getByLabel('Recognized text')).toHaveValue(/MOVIE NIGHT/i, { timeout: 20000 })
  expect(uploads).toBe(0)
  await dialog.getByLabel('Title', { exact: true }).fill('Feature night')
  await save(dialog)
  expect(uploads).toBe(1)
})
