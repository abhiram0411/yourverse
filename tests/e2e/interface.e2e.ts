import { expect } from '@playwright/test'
import { accessible, account, authenticate, button, openModule, fits, records, test } from './helpers'

test('landing and registration reflow across desktop, tablet and narrow phone', async ({ page }) => {
  await page.goto('/')
  const open = button(page, 'Get started').first()
  await expect(open).toBeVisible()
  await expect(page).toHaveTitle(/YourVerse/)
  await expect(page.getByRole('link', { name: 'YourVerse home' })).toBeVisible()
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'YourVerse')
  const manifest = await page.request.get('/manifest.webmanifest')
  expect(await manifest.json()).toMatchObject({ short_name: 'YourVerse', start_url: '/' })
  for (const path of ['/privacy.html', '/terms.html', '/offline.html']) {
    const html = await (await page.request.get(path)).text()
    expect(html).toContain('YourVerse')
    expect(html).not.toContain('Daylo')
    expect(html).not.toContain('VYRA')
  }
  await accessible(page)
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 740 })
    await fits(page)
  }
  await button(page, 'Switch to dark mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('html[data-ink]')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await accessible(page)
  await open.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await accessible(page)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
})

test('the ice landing switches to monochrome after sign-in and returns on logout', async ({ page }) => {
  const user = account()
  const logo = '.brand img[src="/icon.svg"]'
  const palette = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => {
        const style = getComputedStyle(node)
        return ['--bg', '--surface', '--text', '--accent', '--tint', '--border', '--focus'].map((key) =>
          style.getPropertyValue(key).trim(),
        )
      })
  await page.goto('/')
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await button(page, 'Switch to dark mode').click()
    const expected = await palette('.landing')
    expect(expected[0]).toBe(theme === 'light' ? '#f5f9ff' : '#070f20')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', expected[0])
    await expect(page.locator('.landing-nav ' + logo)).toBeVisible()
    await button(page, 'Sign in').first().click()
    await expect(page.locator('.auth-panel ' + logo)).toBeVisible()
    expect(await palette('.auth-panel')).toEqual(expected)
    await page.keyboard.press('Escape')
    await authenticate(page, user, theme === 'light')
    await expect(page.locator('.sidebar ' + logo)).toBeVisible()
    await expect(page.locator('.sidebar ' + logo)).toHaveCSS('filter', 'none')
    expect((await palette('.workspace'))[0]).toBe(theme === 'light' ? '#f4f4f4' : '#121212')
    await openModule(page, 'Calendar')
    expect((await palette('.workspace'))[0]).toBe(theme === 'light' ? '#f4f4f4' : '#121212')
    await button(page, 'Sign out').click()
    await expect(page.locator('.landing')).toBeVisible()
  }
})

test('Shopping uses the blue YourVerse tab icon on a direct load and after navigation', async ({
  workspace: page,
}) => {
  await openModule(page, 'Shopping')
  const icon = page.locator('link[rel~="icon"]').last()
  await expect(page).toHaveTitle('Shopping · YourVerse')
  await expect(icon).toHaveAttribute('href', '/yourverse-tab-32.png')
  await page.reload()
  await expect(page).toHaveTitle('Shopping · YourVerse')
  await expect(icon).toHaveAttribute('href', '/yourverse-tab-32.png')
  const dimensions = await icon.evaluate(async (link) => {
    const image = new Image()
    image.src = (link as HTMLLinkElement).href
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 32
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, 32, 32).data
    let blue = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 150 && pixels[i + 2] > pixels[i] + 50) blue++
    }
    return { width: image.naturalWidth, height: image.naturalHeight, blue }
  })
  expect(dimensions).toMatchObject({ width: 32, height: 32 })
  expect(dimensions.blue).toBeGreaterThan(32 * 32 * 0.4)
})

test.describe('motion on', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('loss of WebGL leaves a visual fallback and working sign in', async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        value(this: HTMLCanvasElement, type: string, options?: object) {
          return type.includes('webgl') ? null : Reflect.apply(getContext, this, [type, options])
        },
      })
    })
    await page.goto('/')
    const fallback = page.locator('.orb-art img').first()
    await expect(fallback).toBeVisible()
    await page.locator('.orb-art').hover()
    await button(page, 'Sign in').first().click()
    await expect(page.getByRole('dialog').getByLabel('Email')).toBeEditable()
    const light = page.locator('.orb-art[data-ready=true] canvas')
    await expect(light).toBeVisible()
    expect(await light.evaluate((c: HTMLCanvasElement) => !!c.getContext('2d'))).toBe(true)
    await expect(fallback).toHaveJSProperty('complete', true)
    expect(await fallback.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  })

  test('one mesh canvas, reversible theme, no stranded overlay after interrupt', async ({ page }) => {
    // Simulate a capable CPU on the small CI runner. Chromium still renders real WebGL.
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        hardwareConcurrency: { value: 8 },
        deviceMemory: { value: 8 },
      })
    })
    await page.goto('/')
    const mesh = page.locator('.orb-art[data-ready=true] canvas')
    await expect(page.locator('.orb-art img')).toBeVisible()
    await page.locator('.orb-art').hover()
    await expect(mesh).toBeVisible({ timeout: 15_000 })
    const toggle = page.getByRole('button', { name: /Switch to (light|dark) mode/ })
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('html')).toHaveAttribute('data-ink', 'in')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(toggle).toBeFocused()
    await expect(page.locator('canvas')).toHaveCount(1)
    await expect(page.locator('html[data-ink]')).toHaveCount(0)
    await toggle.click({ clickCount: 3 })
    await page.setViewportSize({ width: 1000, height: 800 })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('canvas')).toHaveCount(1)
    await expect(page.locator('html[data-ink]')).toHaveCount(0)
    await expect(mesh).toBeVisible()
    await mesh.evaluate((canvas) => {
      const gl = (canvas as HTMLCanvasElement).getContext('webgl2')
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    })
    await expect.poll(() => mesh.evaluate((c: HTMLCanvasElement) => !!c.getContext('2d'))).toBe(true)
    await expect(page.locator('.orb-art img')).toHaveCSS('opacity', '0')
    await button(page, 'Get started').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})

test('authenticated dashboard and empty editor have accessible controls', async ({
  workspace: page,
}) => {
  await accessible(page)
  await openModule(page, 'Notes')
  await button(page, 'Add note').first().click()
  await accessible(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await button(page, 'Switch to dark mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await accessible(page)
})

test('Tasks and Fitness have separate targets on a laptop', async ({ workspace: page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.evaluate(() => document.fonts.ready)
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  await expect(button(nav, 'Inventory')).toHaveCount(0)
  await expect(button(nav, 'Planner')).toHaveCount(0)
  const tasks = button(nav, 'Tasks')
  const fitness = button(nav, 'Fitness')
  await expect(tasks).toBeInViewport()
  await expect(fitness).toBeInViewport()
  const a = (await tasks.boundingBox())!
  const b = (await fitness.boundingBox())!
  expect(a.y + a.height).toBeLessThanOrEqual(b.y)
  await openModule(page, 'Tasks')
  await expect(tasks).toHaveAttribute('aria-current', 'page')
  await expect(page).toHaveTitle('Tasks · YourVerse')
  await openModule(page, 'Fitness')
  await expect(fitness).toHaveAttribute('aria-current', 'page')
  await expect(tasks).not.toHaveAttribute('aria-current', 'page')
  await fits(page)
})

test.describe('small touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 670 } })
  test('phone alerts require permission and a separate opt-in for workout names', async ({
    workspace: page,
  }) => {
    // Simulate the browser permission UI. This test never triggers a system notification.
    await page.evaluate(() => {
      Object.defineProperty(window, 'Notification', {
        configurable: true,
        value: class {
          static permission = 'default'
          static async requestPermission() {
            this.permission = 'granted'
            return this.permission
          }
          close() {}
        },
      })
    })
    const dialog = page.getByRole('dialog')
    await button(page, 'Settings').tap()
    await button(page, 'Reminders').tap()
    const names = dialog.getByLabel('Show workout and exercise names on this device')
    await expect(names).toHaveCount(0)
    await button(dialog, 'Allow browser notifications').tap()
    await expect(dialog.getByLabel('Browser alerts while open')).toBeChecked()
    await expect(names).not.toBeChecked()
    await names.check()
    await fits(page)
    await button(dialog, 'Save').tap()
    await expect(dialog).toBeHidden()
    await button(page, 'Reminders').tap()
    await expect(names).toBeChecked()
    await button(dialog, 'Close').tap()
    await expect(dialog).toBeHidden()
    await page.evaluate(() => {
      Object.defineProperty(Notification, 'permission', { value: 'denied' })
    })
    await button(page, 'Reminders').tap()
    await expect(dialog.getByText(/Notifications are blocked/)).toBeVisible()
    await expect(dialog.getByLabel('Due reminders')).toBeChecked()
    await expect(names).toHaveCount(0)
    await fits(page)
  })

  test('a camera photo and reason save without completing a form or uploading on cancel', async ({
    workspace: page,
  }) => {
    const shortcuts = page.getByRole('navigation', { name: 'Shortcuts' })
    const dialog = page.getByRole('dialog')
    const camera = dialog.locator('input[type=file][capture="environment"]')
    const reason = 'Remember the room number'
    let uploads = 0
    page.on('request', (request) => {
      if (request.url().endsWith('/api/local') && request.postDataJSON()?.action === 'upload') uploads++
    })
    for (const action of ['Cancel', 'Save']) {
      await button(shortcuts, 'Capture').tap()
      await expect(camera).toHaveAccessibleName('Take a photo')
      await expect(dialog.getByLabel('Title', { exact: true })).toBeHidden()
      await camera.setInputFiles('public/design/living-orb-640.webp')
      await expect(button(dialog, 'Remove photo')).toBeVisible()
      await dialog.getByLabel('Why I saved this').fill(reason)
      await expect(dialog.getByRole('textbox')).toHaveCount(1)
      await fits(page)
      expect(uploads).toBe(0)
      await button(dialog, action).tap()
      await expect(dialog).toBeHidden()
      if (action === 'Cancel') expect(await records(page, 'captures')).toEqual([])
    }
    expect(uploads).toBe(1)
    await page.reload()
    const captures = await records(page, 'captures')
    expect(captures).toMatchObject([
      { title: expect.stringMatching(/\S/), reason, photo: expect.stringMatching(/^[a-f0-9]{64}$/) },
    ])
    await button(shortcuts, 'Modules').tap()
    await button(dialog, 'Supermemory').tap()
    const stamp = page.getByRole('article').filter({ hasText: reason }).locator('time')
    await expect(stamp).toBeVisible()
    await expect(stamp).toHaveAttribute('datetime', String(captures[0].created))
    await expect(stamp).toHaveText(/^Saved .+\d{1,2}:\d{2}/)
    const graph = page.getByRole('region', { name: 'Supermemory trends' })
    await expect(graph).toContainText('Memories saved')
    await expect(graph.getByRole('button', { name: / · 1$/ })).toHaveCount(1)
    await fits(page)
  })

  test('Settings replaces Inbox and old capture bookmarks open Supermemory', async ({
    workspace: page,
  }) => {
    const bar = page.getByRole('navigation', { name: 'Shortcuts' })
    const drawer = page.getByRole('dialog')
    await button(bar, 'Modules').tap()
    await expect(button(drawer, 'Inventory')).toHaveCount(0)
    await button(drawer, 'Calendar').tap()
    await expect(page.getByRole('region', { name: 'Calendar and agenda' })).toBeVisible()
    await expect(button(bar, 'Inbox')).toHaveCount(0)
    await button(bar, 'Settings').tap()
    await expect(page).toHaveURL('/app/settings')
    await expect(button(bar, 'Settings')).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.phone-signout')).toBeVisible()
    await button(bar, 'Modules').tap()
    await expect(button(drawer, 'Settings')).toHaveCount(0)
    await expect(button(drawer, 'Inbox')).toHaveCount(0)
    await page.goto('/app/inbox')
    await expect(page).toHaveURL('/app/collections')
    await expect(page.getByRole('heading', { name: 'Supermemory', exact: true })).toBeVisible()
    await fits(page)
  })

  test('module drawer and task entry can be used at 320 px', async ({ workspace: page }) => {
    await accessible(page)
    await button(page, 'Modules').tap()
    const drawer = page.getByRole('dialog')
    await accessible(page)
    await button(drawer, 'Tasks').tap()
    await expect(drawer).toBeHidden()
    await expect(page).toHaveURL('/app/tasks')
    await expect(page.getByRole('heading', { name: 'Tasks', exact: true, level: 1 })).toBeVisible()
    await fits(page)
    await button(page, 'Add task').first().tap()
    const editor = page.getByRole('dialog')
    await editor.getByLabel('Title', { exact: true }).fill('Pack lunch')
    await fits(page)
    await button(editor, 'Save').tap()
    await expect(page.getByText('Pack lunch', { exact: true })).toBeVisible()
    await fits(page)
  })
})
