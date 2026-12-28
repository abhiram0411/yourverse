import { executablePath } from './chromium.ts'
// Smoke-test a production build with its real CSP, no external requests or user data.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
const headers = readFileSync('dist/_headers', 'utf8')
const csp = headers.match(/Content-Security-Policy: (.*)/)[1]
assert.match(headers, /\/app\*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: private, no-store/)
const publicSite = existsSync('dist/sitemap.xml')
if (publicSite) {
  const html = readFileSync('dist/index.html', 'utf8')
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8')
  const landing = html.match(/<link rel="canonical" href="([^"]+)" \/>/)?.[1]
  assert(landing)
  assert.match(html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, ''), /<h1>YourVerse daily planner app<\/h1>/)
  assert.equal(new URL(landing).pathname, '/')
  const slugs = ['weekly-planner', 'calendar-planner', 'notes-organizer', 'workout-log', 'meal-log', 'expense-tracker', 'planner-without-account']
  const urls = [landing, ...slugs.map((slug) => landing + slug)]
  const website = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
  assert.equal(website.publisher.logo, landing + 'icon-512.png')
  assert(html.includes('rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"'))
  assert(html.includes('rel="icon" type="image/png" sizes="32x32" href="/yourverse-tab-32.png"'))
  const tabIcon = readFileSync('dist/yourverse-tab-32.png')
  assert.equal(tabIcon.readUInt32BE(16), 32)
  assert.equal(tabIcon.readUInt32BE(20), 32)
  for (const size of [192, 512]) {
    const png = readFileSync(`dist/icon-${size}.png`)
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
    if (size === 192) assert(readFileSync('dist/favicon.ico').subarray(22).equals(png))
  }
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => entry[1]),
    urls,
  )
  assert.equal(readFileSync('dist/sitemap.txt', 'utf8'), urls.join('\n') + '\n')
  assert(readFileSync('dist/robots.txt', 'utf8').includes(`Sitemap: ${landing}sitemap.txt`))
  assert.match(headers, /\/sitemap\.xml\n  Cache-Control: no-cache/)
  assert.match(headers, /\/sitemap\.txt\n  Cache-Control: no-cache/)
  assert(!csp.includes('cloudflareinsights.com'), 'Default CSP must exclude analytics')
  if (landing === 'https://yourverse-workspace.pages.dev/') {
    for (const url of urls) assert(headers.includes(url + '\n  ! Content-Security-Policy'))
  }
  const traffic = readFileSync('dist/traffic.js', 'utf8')
  for (const [url, allowed] of [
    ['https://yourverse-workspace.pages.dev/', true],
    ...slugs.map((slug) => ['https://yourverse-workspace.pages.dev/' + slug, true]),
    ['https://yourverse-workspace.pages.dev/calendar-planner?code=example', false],
    ['https://yourverse-workspace.pages.dev/app', false],
    ['https://yourverse-workspace.pages.dev/app/calendar', false],
    ['https://yourverse-workspace.pages.dev/?code=example', false],
    ['https://yourverse-workspace.pages.dev/#error=example', false],
    ['https://preview.yourverse-workspace.pages.dev/', false],
  ]) {
    const appended = []
    runInNewContext(traffic, {
      location: new URL(url),
      document: {
        querySelector: () => null,
        createElement: () => ({ dataset: {} }),
        head: { append: (script) => appended.push(script) },
      },
    })
    assert.equal(appended.length, allowed ? 1 : 0, url)
    if (allowed) {
      assert.equal(appended[0].src, 'https://static.cloudflareinsights.com/beacon.min.js')
      assert.equal(JSON.parse(appended[0].dataset.cfBeacon).spa, false)
    }
  }
  assert(html.includes(`property="og:url" content="${landing}"`))
  assert(html.includes(`property="og:image" content="${landing}design/share-card.jpg"`))
  const image = landing + 'design/share-card.jpg'
  assert.equal(website.image, image)
  assert.equal(website.mainEntity['@type'], 'WebApplication')
  assert.equal(website.mainEntity.url, landing)
  assert(website.mainEntity.featureList.includes('Browser-only workspace without an account'))
  assert(website.mainEntity.featureList.includes('Workspace export'))
  assert(!website.mainEntity.aggregateRating && !website.mainEntity.review)
  const robots = readFileSync('dist/robots.txt', 'utf8')
  assert.deepEqual([...robots.matchAll(/^User-agent: (.+)$/gm)].map((entry) => entry[1]), ['*'])
  assert.deepEqual([...robots.matchAll(/^Disallow: (.+)$/gm)].map((entry) => entry[1]), ['/app', '/api/'])
  assert(!/name="robots" content="[^"]*noindex/i.test(html))
  assert(html.includes('href="/weekly-planner"'))
  const noAccount = readFileSync('dist/planner-without-account.html', 'utf8')
  assert.match(noAccount, /<h1>Daily planner without an account<\/h1>/)
  assert(noAccount.includes('Settings → Export data') && noAccount.includes('Does not automatically sync'))
  const guide = readFileSync('dist/weekly-planner.html', 'utf8')
  assert.match(guide, /<h1>How to plan your week/)
  assert(guide.includes('rel="canonical" href="https://yourverse-workspace.pages.dev/weekly-planner"'))
  assert(guide.includes('A reusable weekly planning checklist'))
  const titles = new Set()
  for (const slug of slugs) {
    const content = readFileSync('dist/' + slug + '.html', 'utf8')
    const target = 'https://yourverse-workspace.pages.dev/' + slug
    assert(html.includes('href="/' + slug + '"'))
    assert(content.includes('rel="canonical" href="' + target + '"'))
    assert(content.includes('property="og:url" content="' + target + '"'))
    assert.equal([...content.matchAll(/<h1>/g)].length, 1)
    const title = content.match(/<title>([^<]+)<\/title>/)[1]
    assert(!titles.has(title))
    titles.add(title)
    for (const other of slugs.filter((value) => value !== slug)) assert(content.includes('href="/' + other + '"'))
    assert(content.includes('src="/traffic.js"'))
    for (const field of ['title', 'description', 'image', 'image:alt']) {
      const value = (key) => content.match(new RegExp(key + field + '" content="([^"]+)"'))?.[1]
      assert(value('property="og:'))
      assert.equal(value('name="twitter:'), value('property="og:'))
    }
    assert(!/name="robots" content="[^"]*noindex/i.test(content))
    const schema = JSON.parse(content.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
    assert.equal(schema.url, target)
    assert.equal(schema.breadcrumb.itemListElement[1].item, target)
  }
  assert(html.includes('name="robots" content="max-image-preview:large"'))
  assert(html.includes('name="twitter:card" content="summary_large_image"'))
  assert(html.includes('property="og:image:type" content="image/jpeg"'))
  assert(html.includes('property="og:image:width" content="1200"'))
  assert(html.includes('property="og:image:height" content="630"'))
  assert(html.includes(`property="og:image:secure_url" content="${image}"`))
  for (const field of ['title', 'description', 'image', 'image:alt']) {
    const values = (key) =>
      [...html.matchAll(new RegExp(`${key}${field}"\\s+content="([^"]+)"`, 'g'))].map((m) => m[1])
    const og = values('property="og:')
    assert.equal(og.length, 1, field)
    assert.deepEqual(values('name="twitter:'), og)
  }
  assert(readFileSync('dist/robots.txt', 'utf8').includes(`Sitemap: ${landing}sitemap.xml`))
}
const server = await preview({
  preview: {
    host: '127.0.0.1',
    port: 4174,
    strictPort: true,
    headers: { 'Content-Security-Policy': csp },
  },
})
const browser = await chromium.launch({
  executablePath,
})
const origin = 'http://127.0.0.1:4174'
try {
  // The same public heading, description and guide links are useful without JS.
  const staticContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 850 } })
  const staticPage = await staticContext.newPage()
  await staticPage.goto(origin, { waitUntil: 'load' })
  assert.equal(await staticPage.locator('h1').count(), 1)
  assert.equal(await staticPage.locator('h1').innerText(), 'YourVerse daily planner app')
  assert(await staticPage.locator('#startup-copy h1').isVisible())
  assert(await staticPage.locator('#startup-copy a[href="/weekly-planner"]').isVisible())
  await staticContext.close()
  for (const width of [390, 1366]) {
    const context = await browser.newContext({
      viewport: { width, height: 850 },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    )
    await page.addInitScript(() => {
      window.lcp = 0
      window.cls = 0
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.lcp = e.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto(origin, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Get started' }).first().waitFor()
    assert.equal(await page.locator('.orb-float img').getAttribute('alt'), 'Blue dotted globe representing YourVerse')
    assert.equal(await page.locator('.orb-art').getAttribute('aria-hidden'), 'true')
    assert.equal(await page.locator('#startup-copy').count(), 0)
    assert.equal(await page.locator('.landing h1').count(), 1)
    // A logo next to the brand's visible text is intentionally decorative.
    assert.deepEqual(await page.locator('.landing img').evaluateAll(imgs => imgs
      .filter(img => !img.getAttribute('alt')?.trim() &&
        !(img.getAttribute('alt') === '' && img.closest('.brand')?.textContent.trim() === 'YourVerse'))
      .map(img => img.getAttribute('src'))), [])
    if (publicSite) {
      const card = await context.request.get(origin + '/design/share-card.jpg')
      assert.equal(card.status(), 200)
      assert.match(card.headers()['content-type'], /^image\/jpeg/)
      const dimensions = await page.evaluate(async () => {
        const img = new Image()
        img.src = '/design/share-card.jpg'
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      })
      assert.deepEqual(dimensions, [1200, 630])
      for (const [label, path] of [
        ['Privacy', '/privacy.html'],
        ['Terms', '/terms.html'],
      ]) {
        assert.equal(
          await page.getByRole('link', { name: label, exact: true }).first().getAttribute('href'),
          path,
        )
        const response = await context.request.get(origin + path)
        assert.equal(response.status(), 200)
        assert.match(await response.text(), /<h1>[^<]+<\/h1>/)
      }
    }
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    const { files, scripts, cls, lcp } = await page.evaluate(async () => ({
      files: (
        await Promise.all(
          (await caches.keys()).map(async (k) =>
            (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname),
          ),
        )
      ).flat(),
      scripts: performance
        .getEntriesByType('resource')
        .map((r) => new URL(r.name).pathname)
        .filter((n) => n.endsWith('.js')),
      cls: window.cls,
      lcp: window.lcp,
    }))
    assert(files.includes('/offline.html'))
    assert(files.every((f) => !f.includes('/api/') && !f.startsWith('/app') && !f.includes('/auth/')))
    assert(scripts.every((f) => !f.includes('OrbScene') && !f.includes('tesseract')))
    if (process.env.VITE_SUPABASE_URL) assert(scripts.every((f) => !f.includes('/hosted-')))
    const total = scripts.reduce((n, s) => n + gzipSync(readFileSync('dist' + s)).length, 0)
    const scene = gzipSync(
      readFileSync('dist/assets/' + readdirSync('dist/assets').find((f) => f.startsWith('OrbScene'))),
    ).length
    console.log({
      width,
      initialJsGzip: total,
      sceneJsGzip: scene,
      cls,
      lcp: Math.round(lcp),
      publicAssets: files.length,
    })
    assert(total <= 250 * 1024 && scene <= 250 * 1024)
    assert.deepEqual(errors, [])
    if (publicSite) {
      for (const slug of ['weekly-planner', 'calendar-planner', 'notes-organizer', 'workout-log', 'meal-log', 'expense-tracker', 'planner-without-account']) {
        assert.equal(await page.locator('a[href="/' + slug + '"]').count() > 0, true)
      }
      for (const slug of ['calendar-planner', 'notes-organizer', 'workout-log', 'meal-log', 'expense-tracker', 'planner-without-account']) {
        const response = await page.goto(origin + '/' + slug + '.html')
        assert.equal(response?.status(), 200)
        assert.equal(await page.locator('h1').count(), 1)
        assert(await page.locator('table').isVisible())
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    await context.setOffline(true)
    await page.goto(origin + '/app/notes')
    await page.getByText('You’re offline', { exact: true }).waitFor({ timeout: 5000 })
    await context.close()
  }
} finally {
  await browser.close()
  await server.close()
}
