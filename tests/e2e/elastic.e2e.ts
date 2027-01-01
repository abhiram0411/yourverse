import { expect } from '@playwright/test'
import { button, test } from './helpers'

test.use({ reducedMotion: 'no-preference' })
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vyra-motion', 'balanced'))
  await page.goto('/')
  await expect(button(page, 'Get started')).toBeVisible()
})

test('the page gives once at either edge and settles without moving the scroll position', async ({
  page,
}) => {
  const main = page.locator('#intro')
  for (const delta of [-100, 100]) {
    const result = await main.evaluate(async (el, delta) => {
      scrollTo(0, delta < 0 ? 0 : document.documentElement.scrollHeight)
      const before = scrollY
      for (let i = 0; i < 3; i++)
        el.dispatchEvent(new WheelEvent('wheel', { deltaY: delta, bubbles: true }))
      const edges = el.getAnimations().filter((a) => a.id === 'page-edge')
      const shift = (edges[0]?.effect as KeyframeEffect)?.getKeyframes()[1].translate
      await Promise.all(edges.map((a) => a.finished))
      return {
        bounce: edges.length,
        shift,
        unchanged: scrollY === before,
        rest: getComputedStyle(el).translate,
      }
    }, delta)
    expect(result).toEqual({
      bounce: 1,
      shift: delta < 0 ? '0px 16px' : '0px -16px',
      unchanged: true,
      rest: 'none',
    })
  }
})

test('fine pointer feedback stops when the system requests reduced motion', async ({ page }) => {
  const action = button(page, 'Get started')
  await action.hover()
  await expect(action).toHaveCSS('animation-name', 'spring-control')
  await expect(action.locator('svg')).toHaveCSS('animation-name', 'spring-icon')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(action).toHaveCSS('animation-name', 'none')
  await expect(action.locator('svg')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced')
  await page.locator('#intro').dispatchEvent('wheel', { deltaY: -120 })
  expect(await page.locator('#intro').evaluate((el) => el.getAnimations().length)).toBe(0)
})

test('a touch at the top uses native scrolling without a second bounce', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const pull = (selector: string) =>
    page.locator(selector).evaluate(async (target) => {
      const send = (type: string, clientY: number) => {
        const touches = [new Touch({ identifier: 1, target, clientX: 140, clientY })]
        return target.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: true,
            touches,
            targetTouches: touches,
            changedTouches: touches,
          }),
        )
      }
      scrollTo(0, 0)
      const native = send('touchstart', 120) && send('touchmove', 180)
      const edges = document.getAnimations().filter((a) => a.id === 'page-edge')
      await Promise.all(edges.map((a) => a.finished))
      return { native, bounce: edges.length }
    })
  await expect(pull('#intro')).resolves.toEqual({ native: true, bounce: 0 })
  await expect(pull('#capture-example')).resolves.toEqual({ native: true, bounce: 0 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced')
  await expect(pull('#intro')).resolves.toEqual({ native: true, bounce: 0 })
})

test('the mode thumb stretches in both directions without a view transition', async ({ page }) => {
  const toggle = page.locator('.tone-btn')
  await page.evaluate(() => {
    Object.defineProperty(document, 'startViewTransition', { value: undefined })
    document.addEventListener('animationstart', (e) => {
      if (e.animationName === 'gel-thumb')
        document.body.dataset.thumb = document.documentElement.dataset.theme
    })
  })
  for (const theme of ['dark', 'light']) {
    await toggle.press('Enter')
    await expect(page.locator('body')).toHaveAttribute('data-thumb', theme)
    await expect(toggle).not.toHaveAttribute('data-pop', theme)
    await expect(page.locator('.ink-rim')).toHaveCount(0)
    await expect(toggle).toBeFocused()
  }
})
