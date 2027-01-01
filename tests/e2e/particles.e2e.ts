import { expect } from '@playwright/test'
import { button, fits, test } from './helpers'

test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })

test('touch moves the globe and jumps a letter without adding playback controls', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
  await page.goto('/')
  const art = page.locator('.orb-art')
  await expect(art).toBeVisible()
  await expect(art.locator('img')).toBeVisible()
  const firstLetter = page.locator('.orb-stage h1 g').first()
  await firstLetter.locator('rect').tap({ force: true })
  await expect
    .poll(() => firstLetter.locator('text').evaluate((el) => el.getAnimations().length))
    .toBe(1)
  await expect(page.locator('.orb-stage').getByRole('button')).toHaveCount(0)
  await art.tap({ position: { x: 122, y: 160 } })
  const moved = () =>
    page
      .locator('.orb-float, .orb-stage h1 svg')
      .evaluateAll((nodes) =>
        nodes.every((node) => Math.abs(new DOMMatrix(getComputedStyle(node).transform).m42) > 1),
      )
  await expect.poll(moved).toBe(true)
  await expect(page.locator('.orb-art[data-ready=true] canvas')).toBeVisible({ timeout: 15000 })
  await expect(page.locator('.orb-stage').getByRole('button')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(art.locator('canvas')).toHaveCount(0)
  await expect(art.locator('img')).toHaveCSS('opacity', '1')
  await firstLetter.locator('rect').tap()
  expect(await firstLetter.locator('text').evaluate((el) => el.getAnimations().length)).toBe(0)
  for (const layer of await page.locator('.orb-float, .orb-stage h1 svg').all()) {
    await expect(layer).toHaveCSS('animation-name', 'none')
    await expect(layer).toHaveCSS('transform', 'none')
  }
  await fits(page)
})

test('touch scroll leaves the sign-in controls and capture example reachable', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.hero')).toHaveCSS('position', 'sticky')
  await page.evaluate(() => scrollTo(0, innerHeight * 0.72))
  await expect(page.locator('.connections')).toHaveCSS('clip-path', /^circle\([1-9]/)
  await expect
    .poll(() =>
      page.locator('.orb-art').evaluate((el) => el.getBoundingClientRect().width / el.clientWidth),
    )
    .toBeGreaterThan(2)
  await page.evaluate(() => scrollTo(0, innerHeight + 200))
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
  await page.getByLabel('Example capture').scrollIntoViewIfNeeded()
  await expect(page.getByLabel('Example capture')).toBeInViewport()
  await expect(page.locator('.connections')).toHaveCSS('clip-path', 'none')
  await page.evaluate(() => scrollTo(0, 0))
  await button(page, 'Get started').first().tap()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test.describe('mouse and trackpad', () => {
  test.use({ hasTouch: false })
  test('scroll zooms the globe until reduced motion takes over', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
    await page.goto('/')
    const art = page.locator('.orb-art')
    await expect(art).toBeVisible()
    const zoom = () => art.evaluate((el) => el.getBoundingClientRect().width / el.clientWidth)
    await page.evaluate(() => scrollTo(0, 170))
    await expect.poll(zoom).toBeGreaterThan(1.04)
    await expect(page.locator('html')).toHaveClass(/lenis/)
    const name = page.locator('.orb-stage h1')
    await expect
      .poll(() => name.evaluate((el) => el.getBoundingClientRect().width / el.clientWidth))
      .toBeGreaterThan(1.04)
    await page.evaluate(() => scrollTo(0, innerHeight * 0.72))
    await expect(page.locator('.connections')).toHaveCSS('clip-path', /^circle\([1-9]/)
    await page.evaluate(() => scrollTo(0, innerHeight))
    await expect(page.getByLabel('Example capture')).toBeInViewport()
    await expect(page.locator('.connections')).toHaveCSS('clip-path', 'none')
    await page.evaluate(() => scrollTo(0, 170))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(zoom).toBeLessThan(1.01)
    await expect(page.locator('html')).not.toHaveClass(/lenis/)
    await expect(art.locator('img')).toHaveCSS('animation-name', 'none')
    await art.click()
    await expect(art.locator('canvas')).toHaveCount(0)
  })
})

test('data saver rotates the map without loading WebGL and keeps the capture shortcut', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  await page.goto('/')
  const art = page.locator('.orb-art')
  await page.addStyleTag({ content: '.orb-float { animation:none!important }' })
  const canvas = art.locator('canvas')
  await expect(canvas).toBeVisible()
  await expect(art.locator('img')).toHaveCSS('opacity', '0')
  expect(await canvas.evaluate((c: HTMLCanvasElement) => !!c.getContext('2d'))).toBe(true)
  const first = await canvas.screenshot()
  await expect.poll(async () => first.equals(await canvas.screenshot())).toBe(false)
  await page.getByRole('link', { name: 'Try a capture' }).press('Enter')
  await expect(page).toHaveURL('/#connections')
  await expect(page.getByLabel('Example capture')).toBeInViewport()
})

test('capture drafts stay local and a repeated suggestion returns to the right mobile preview', async ({
  page,
}) => {
  await page.goto('/')
  const input = page.getByLabel('Example capture')
  const original = await input.inputValue()
  await input.fill('Dentist appointment')
  await button(page, 'Next workflow').tap()
  await expect(input).not.toHaveValue('Dentist appointment')
  await button(page, 'Previous workflow').tap()
  await expect(input).toHaveValue('Dentist appointment')
  const link = page.getByRole('link', { name: 'Calendar', exact: true })
  const picker = page.getByRole('combobox', { name: 'Module example' })
  const title = page.getByRole('heading', { name: 'Sunday in Kochi' })
  await link.tap()
  await expect(title).toBeInViewport()
  await expect(picker).toBeInViewport()
  await picker.selectOption({ label: 'Finance' })
  await expect(page.getByRole('heading', { name: 'Travel expenses' })).toBeInViewport()
  await button(page, 'Next module').tap()
  await expect(page.getByRole('heading', { name: 'Films for the train' })).toBeInViewport()
  await link.tap()
  await expect(title).toBeInViewport()
  await expect(page).toHaveURL('/#tool-Calendar')
  await fits(page)
  await page.reload()
  await expect(input).toHaveValue(original)
  await expect(title).toBeInViewport()
  await input.fill('')
  await expect(page.getByText('Enter a thought to see a suggestion.')).toBeVisible()
  await button(page, 'Reset').tap()
  await expect(input).toHaveValue(original)
})

test('sample analytics respond to a tap and keyboard navigation on a narrow phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 670 })
  await page.goto('/')
  const graph = page.getByRole('region', { name: 'A week at a glance' })
  await expect(button(graph, 'Tasks')).toHaveAttribute('aria-pressed', 'true')
  await expect(graph).toContainText('2 tasks completed')
  await button(graph, 'Training').tap()
  await expect(button(graph, 'Training')).toHaveAttribute('aria-pressed', 'true')
  await button(graph, 'Thu · Thursday, 10 Dec').tap()
  await expect(graph).toContainText('0 minutes trained')
  const wednesday = button(graph, 'Wed · Wednesday, 9 Dec')
  await wednesday.press('Enter')
  await expect(wednesday).toHaveAttribute('aria-pressed', 'true')
  await expect(graph).toContainText('45 minutes trained')
  await button(graph, 'Spending').press('Enter')
  await expect(button(graph, 'Spending')).toHaveAttribute('aria-pressed', 'true')
  await fits(page)
})

test.describe('desktop module explorer', () => {
  test.use({ hasTouch: false, viewport: { width: 1440, height: 900 } })

  test('a mouse preview is temporary until the module is chosen', async ({ page }) => {
    await page.goto('/')
    await page.locator('#modules').scrollIntoViewIfNeeded()
    const modules = page.getByRole('group', { name: 'Module examples' })
    await expect(modules.getByRole('button')).toHaveCount(10)
    await expect(button(modules, 'Inbox')).toHaveCount(0)
    await expect(button(modules, 'Tasks')).toBeVisible()
    await expect(button(modules, 'Planner')).toHaveCount(0)
    await expect(button(modules, 'Inventory')).toHaveCount(0)
    await expect(button(modules, 'Supermemory')).toBeVisible()
    const finance = button(modules, 'Finance')
    const example = page.getByRole('heading', { name: 'Travel expenses' })
    await finance.hover()
    await expect(example).toBeVisible()
    await page.locator('.directory-head').hover()
    await expect(example).toHaveCount(0)
    await finance.click()
    await page.locator('.directory-head').hover()
    await expect(example).toBeVisible()
    await expect(finance).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Previous module').press('Enter')
    await expect(button(page, 'Shopping')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('desktop globe', () => {
  test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } })

  test('the globe and both words float before interaction and follow in opposite directions', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
    await page.goto('/')
    const layers = page.locator('.orb-stage h1 svg, .orb-float')
    await expect(layers).toHaveCount(3)
    await expect(page.locator('.orb-stage')).toHaveAttribute('data-active', 'true')
    const positions = () => layers.evaluateAll((els) => els.map((el) => getComputedStyle(el).translate))
    const initial = await positions()
    await expect
      .poll(async () => (await positions()).every((y, i) => y !== initial[i] && y !== 'none'))
      .toBe(true)
    const first = (await layers.first().boundingBox())!
    await page.mouse.move(first.x + first.width * 0.35, first.y + first.height * 0.5)
    const offsets = () =>
      layers.evaluateAll((els) => els.map((el) => new DOMMatrix(getComputedStyle(el).transform).m41))
    await expect
      .poll(async () => {
        const [your, verse, globe] = await offsets()
        return your > 4 && verse > 4 && globe < -5
      })
      .toBe(true)
    await page.mouse.move(1, 1)
    await expect.poll(offsets).toEqual([0, 0, 0])
    await expect(page.locator('.orb-art[data-ready=true] canvas')).toBeVisible({ timeout: 15000 })
  })

  test('the map keeps rotating while a letter stays raised until pointer exit', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
    await page.goto('/')
    await page.addStyleTag({
      content: '.orb-float, .orb-stage h1 svg { animation:none!important; transform:none!important }',
    })
    const canvas = page.locator('.orb-art[data-ready=true] canvas')
    await expect(canvas).toBeVisible({ timeout: 15000 })
    await expect(page.locator('.orb-float img')).toHaveCSS('opacity', '0')
    const clip = (await canvas.boundingBox())!
    const first = await page.screenshot({ clip })
    await expect.poll(async () => first.equals(await page.screenshot({ clip }))).toBe(false)
    // A tiny restored scroll offset and moving the cursor must not lock the map.
    await page.evaluate(() => scrollTo(0, 4))
    await page.mouse.move(clip.x + clip.width * 0.75, clip.y + clip.height * 0.5)
    const sample = {
      x: clip.x + clip.width * 0.28,
      y: clip.y + clip.height * 0.34,
      width: 70,
      height: 65,
    }
    const before = await page.screenshot({ clip: sample })
    await expect
      .poll(async () => {
        await page.mouse.move(clip.x + clip.width * 0.76, clip.y + clip.height * 0.5)
        return before.equals(await page.screenshot({ clip: sample }))
      })
      .toBe(false)
    await page.evaluate(() => scrollTo(0, 0))
    const letters = page.locator('.orb-stage h1 g')
    await expect(letters).toHaveCount(9)
    for (const i of [1, 6]) {
      const letter = letters.nth(i)
      await letter.locator('rect').hover()
      const glyph = letter.locator('text')
      const movement = () => glyph.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42)
      await expect.poll(movement).toBeLessThan(-8)
      await glyph.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
      const held = await page.screenshot({ clip: sample })
      await expect.poll(async () => held.equals(await page.screenshot({ clip: sample }))).toBe(false)
      expect(await movement()).toBeLessThan(-8)
      expect(
        await letters
          .first()
          .locator('text')
          .evaluate((el) => el.getAnimations().length),
      ).toBe(0)
      await page.mouse.move(1, 1)
      await expect.poll(movement).toBe(0)
    }
  })

  test('the particle response stays local to the pointer on the floating globe', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
    await page.goto('/')
    // Isolate the shader from the whole-layer motion measured in the previous test.
    await page.addStyleTag({
      content:
        '.orb-float, .orb-stage h1 svg { animation:none!important; transform:none!important; transition:none!important }',
    })
    const heading = page.getByRole('heading', { name: 'YourVerse', exact: true })
    await expect(heading).toBeVisible()
    await expect(heading).toHaveCSS('pointer-events', 'none')
    const art = page.locator('.orb-art')
    await art.evaluate(async (el) => {
      await document.fonts.ready
      await Promise.all(el.getAnimations().map((a) => a.finished))
    })
    await art.hover()
    const canvas = page.locator('.orb-art[data-ready=true] canvas')
    await expect(canvas).toBeVisible({ timeout: 15000 })
    await expect(art.locator('img')).toHaveCSS('opacity', '0')
    const clip = (await canvas.boundingBox())!
    const frame = () => page.screenshot({ clip }).then((png) => png.toString('base64'))
    // Hold the map to compare just the two ripples, without the underlying rotation.
    await page.mouse.down()
    const before = await frame()
    const title = await heading.boundingBox()
    await page.mouse.move(clip.x + clip.width * 0.525, clip.y + clip.height * 0.5)
    const changedRadius = async () =>
      page.evaluate(
        async (frames) => {
          const [a, b] = await Promise.all(
            frames.map(async (encoded) => {
              const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
              const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
              const { width, height } = image
              const context = new OffscreenCanvas(width, height).getContext('2d')!
              context.drawImage(image, 0, 0)
              image.close()
              return context.getImageData(0, 0, width, height)
            }),
          )
          let radius = 0
          for (let i = 0; i < a.data.length; i++) {
            if (a.data[i] === b.data[i]) continue
            const pixel = Math.floor(i / 4)
            const x = (pixel % a.width) / a.width - 0.5
            const y = Math.floor(pixel / a.width) / a.height - 0.5
            radius = Math.max(radius, Math.hypot(x, y))
          }
          return radius
        },
        [before, await frame()],
      )
    await expect.poll(changedRadius).toBeGreaterThan(0.04)
    expect(await changedRadius()).toBeLessThan(0.16)
    await page.mouse.up()
    expect(await heading.boundingBox()).toEqual(title)
    await expect(button(page, 'Get started')).toBeInViewport({ ratio: 1 })
  })
})
