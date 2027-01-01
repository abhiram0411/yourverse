import { executablePath } from './chromium.ts'
// Exercise the deployed build's PKCE return, including a declined authorization.
// All responses are intercepted locally. No provider account or hosted records are used.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
const origin = new URL(readFileSync('dist/sitemap.xml', 'utf8').match(/<loc>([^<]+)/)[1]).origin
const csp = readFileSync('dist/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1]
const db = csp.match(/https:\/\/[a-z]+\.supabase\.co/)[0]
const browser = await chromium.launch({
  executablePath,
})
try {
  const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' })
  page.setDefaultTimeout(12500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let challenge = ''
  let emailRequests = 0
  let verificationLoads = 0
  const captchaEnabled = Boolean(process.env.VITE_TURNSTILE_SITE_KEY)
  const usedCaptchaTokens = new Set()
  let verified = false
  let accept = false
  let expectedProvider = 'github'
  let read = false
  let accountStatus = 403
  const deletions = []
  const id = randomUUID()
  const user = {
    id,
    email: 'pilot@example.invalid',
    role: 'authenticated',
    last_sign_in_at: new Date(Date.now() - 3600000).toISOString(),
    app_metadata: { provider: 'github' },
    user_metadata: {},
  }
  const profile = {
    id: randomUUID(),
    title: 'Test workspace',
    currency: 'INR',
    zone: 'Asia/Kolkata',
    units: 'kg',
    rev: 1,
  }
  const photo = readFileSync('dist/design/living-orb.webp')
  const hash = createHash('sha256').update(photo).digest('hex')
  const reservation = 'a'.repeat(64)
  const records = [
    { kind: 'profiles', data: profile },
    { kind: 'captures', data: { id: randomUUID(), title: 'Photo', rev: 1, photo: hash } },
    { kind: 'inventory', data: { id: randomUUID(), title: 'Item', rev: 1, photo: hash } },
  ]
  const requests = []
  let photoStatus = 200
  await page.route('**/*', async (route) => {
    const req = route.request()
    const u = new URL(req.url())
    if (u.origin === origin) {
      const path = u.pathname === '/' || u.pathname.startsWith('/app') ? '/index.html' : u.pathname
      return route.fulfill({ path: 'dist' + path, headers: { 'Content-Security-Policy': csp } })
    }
    // Simulated challenge for this local intercepted test only; never used by the live site.
    if (u.origin === 'https://challenges.cloudflare.com' && u.pathname === '/turnstile/v0/api.js') {
      verificationLoads++
      return route.fulfill({ contentType: 'application/javascript', body: `
        let sequence = 0;
        window.turnstile = {
          render(element, options) {
            if (options.action !== 'email_login') throw Error('wrong action');
            const id = 'mock-captcha-' + (++sequence);
            const button = document.createElement('button');
            button.id = id; button.type = 'button'; button.textContent = 'Complete test verification';
            button.onclick = () => { options.callback('local-test-token-' + sequence); button.disabled = true; };
            element.append(button); return id;
          },
          remove(id) { document.getElementById(id)?.remove(); }
        };
      ` })
    }
    if (u.origin !== db) {
      errors.push('unexpected origin')
      return route.abort()
    }
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (u.pathname === '/auth/v1/otp') {
      const body = req.postDataJSON()
      assert.equal(req.method(), 'POST')
      assert.equal(body.create_user, false)
      if (captchaEnabled) {
        const token = body.gotrue_meta_security?.captcha_token
        assert.match(token, /^local-test-token-\d+$/)
        assert(!usedCaptchaTokens.has(token), 'A token must not be reused')
        usedCaptchaTokens.add(token)
      }
      assert.equal(body.email, user.email)
      assert.equal(u.searchParams.get('redirect_to'), origin + '/app')
      assert.equal(body.code_challenge_method, 's256')
      assert(body.code_challenge)
      challenge = body.code_challenge
      emailRequests++
      if (emailRequests === 1)
        return route.fulfill({ status: 429, headers, json: { message: 'Internal test detail' } })
      return route.fulfill({ headers, json: {} })
    }
    if (u.pathname === '/auth/v1/authorize') {
      const p = u.searchParams
      if (
        p.get('provider') !== expectedProvider ||
        p.get('redirect_to') !== origin + '/app' ||
        p.get('code_challenge_method') !== 's256'
      )
        errors.push('invalid OAuth parameters')
      challenge = p.get('code_challenge')
      return route.fulfill({
        contentType: 'text/html',
        body:
          '<script>location.replace(' +
          JSON.stringify(origin + '/app' + (accept ? '?code=local-test' : '?error=access_denied')) +
          ')</script>',
      })
    }
    if (u.pathname === '/auth/v1/token') {
      const body = req.postDataJSON()
      verified =
        body.auth_code === 'local-test' &&
        createHash('sha256').update(body.code_verifier).digest('base64url') === challenge
      const part = (data) => Buffer.from(JSON.stringify(data)).toString('base64url')
      const token = [
        part({ alg: 'HS256' }),
        part({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated' }),
        part('test'),
      ].join('.')
      return route.fulfill({
        json: {
          access_token: token,
          refresh_token: randomUUID(),
          token_type: 'bearer',
          expires_in: 3600,
          user,
        },
        headers,
      })
    }
    if (u.pathname === '/functions/v1/yourverse-account') {
      deletions.push(req.postDataJSON())
      return route.fulfill({ status: accountStatus, headers })
    }
    if (u.pathname === '/auth/v1/user') return route.fulfill({ json: user, headers })
    if (u.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers })
    if (u.pathname === '/rest/v1/workspace') {
      read = true
      return route.fulfill({ json: records, headers })
    }
    if (u.pathname === '/rest/v1/media') {
      return route.fulfill({
        json: [
          { hash, bytes: photo.length },
          { hash: reservation, bytes: 1024 },
        ],
        headers,
      })
    }
    const prefix = '/storage/v1/object/photos/' + id + '/'
    if (u.pathname.startsWith(prefix)) {
      const key = u.pathname.slice(prefix.length)
      requests.push(key)
      const status = key === hash ? photoStatus : 404
      if (status !== 200)
        return route.fulfill({ status, json: { message: 'Photo unavailable' }, headers })
      return route.fulfill({ body: photo, contentType: 'image/webp', headers })
    }
    errors.push(u.pathname)
    return route.abort()
  })
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  await page.goto(origin)
  await button('Get started').waitFor()
  assert(!await page.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/assets\/hosted-/.test(new URL(r.name).pathname))), 'Anonymous homepage must not load the hosted SDK')
  await button('Get started').click()
  const signup = page.getByRole('dialog', { name: 'Create your workspace' })
  const linked = [
    ['google', 'Continue with Google'],
    ['apple', 'Sign in with Apple'],
  ]
  await signup.getByText('The beta is for adults 18 and older.', { exact: false }).waitFor()
  for (const [, label] of linked) assert.equal(await button(label).count(), 0)
  assert.equal(await signup.getByRole('link', { name: 'Terms' }).getAttribute('href'), '/terms.html')
  assert.equal(await signup.getByRole('link', { name: 'Privacy' }).getAttribute('href'), '/privacy.html')
  await page.keyboard.press('Escape')
  await button('Sign in').click()
  // Local marks must render without altering the accessible sign-in names or OAuth flow.
  for (const [label, src] of [
    ['Continue with GitHub', '/design/github-mark.svg'],
    ...(process.env.VITE_ENABLE_GOOGLE === 'true' ? [['Continue with Google', '/design/google-g.png']] : []),
  ]) {
    const mark = button(label).locator('img')
    assert.equal(await mark.getAttribute('src'), src)
    assert.equal(await mark.getAttribute('alt'), '')
    assert.equal(await mark.getAttribute('aria-hidden'), 'true')
    await mark.evaluate(async (img) => { await img.decode() })
    assert(await mark.isVisible())
  }
  if (process.env.VITE_ENABLE_EMAIL === 'true')
    assert(await button('Continue with email').locator('svg[aria-hidden="true"]').isVisible())
  assert(await button('Use this browser').locator('svg[aria-hidden="true"]').isVisible())
  for (const [provider, label] of linked) {
    if (process.env['VITE_ENABLE_' + provider.toUpperCase()] !== 'true') {
      assert.equal(await button(label).count(), 0)
      continue
    }
    expectedProvider = provider
    user.app_metadata.provider = provider
    await page.setViewportSize({ width: 320, height: 640 })
    await button(label).click()
    await page.getByRole('alert').waitFor()
    assert(!read)
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    accept = true
    await button(label).click()
    await button('Modules').click()
    const drawer = page.getByRole('dialog', {name: 'Modules'})
    await drawer.waitFor()
    assert.equal(await drawer.getByRole('button', {name: 'Sign out'}).count(), 0)
    assert.equal(await drawer.getByRole('button', {name: 'Settings', exact: true}).count(), 0)
    await drawer.getByRole('button', {name: 'Close', exact: true}).click()
    await button('Settings').click()
    await button('Sign out').waitFor()
    assert(verified && read)
    await button('Sign out').click()
    await button('Get started').waitFor()
    accept = verified = read = false
    await page.setViewportSize({ width: 1280, height: 800 })
    await button('Sign in').click()
    console.log('Simulated ' + provider + ' cancellation, PKCE, workspace and logout passed.')
  }
  expectedProvider = user.app_metadata.provider = 'github'
  const emailButton = button('Continue with email')
  if (process.env.VITE_ENABLE_EMAIL === 'true') {
    await page.setViewportSize({ width: 320, height: 640 })
    assert.equal(verificationLoads, 0, 'Verification must not load before opening email form')
    await emailButton.click()
    const address = page.getByLabel('Account email')
    const send = button('Email me a sign-in link')
    if (captchaEnabled) {
      assert(await send.isDisabled())
      await button('Complete test verification').click()
    }
    await address.fill('invalid')
    await send.click()
    assert.equal(emailRequests, 0)
    await address.fill(user.email)
    await send.click()
    await page.getByText(/Couldn’t request a link/).waitFor()
    assert.equal(await page.getByText('Internal test detail').count(), 0)
    if (captchaEnabled) {
      assert(await send.isDisabled())
      await button('Complete test verification').click()
    }
    await send.click()
    await page.getByText(/If your account is eligible/).waitFor()
    assert.equal(emailRequests, 2)
    if (captchaEnabled) assert.equal(usedCaptchaTokens.size, 2)
    assert(!read)
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.goto(origin + '/app?code=local-test')
    await button('Modules').click()
    const drawer = page.getByRole('dialog', {name: 'Modules'})
    await drawer.waitFor()
    assert.equal(await drawer.getByRole('button', {name: 'Sign out'}).count(), 0)
    assert.equal(await drawer.getByRole('button', {name: 'Settings', exact: true}).count(), 0)
    await drawer.getByRole('button', {name: 'Close', exact: true}).click()
    await button('Settings').click()
    await button('Sign out').waitFor()
    assert(verified && read)
    await button('Sign out').click()
    await button('Get started').waitFor()
    verified = read = false
    await page.setViewportSize({ width: 1280, height: 800 })
    await button('Sign in').click()
    console.log('Simulated existing-account email sign-in, retry, PKCE and logout passed.')
  } else assert.equal(await emailButton.count(), 0)
  await button('Continue with GitHub').click()
  await page.getByRole('alert').waitFor()
  assert(!read)
  accept = true
  await button('Continue with GitHub').click()
  await button('Sign out').waitFor()
  assert(verified && read)
  read = false
  await page.goto(origin)
  await button('Sign out').waitFor()
  assert(read, 'Existing hosted sessions must still reopen from the homepage')
  await button('Profile settings').click()
  const downloads = []
  page.on('download', (file) => downloads.push(file))
  const exportButton = button('Export data')
  const status = page.getByRole('status').filter({ hasText: /Export (ready|failed)/ })
  for (photoStatus of [404, 403, 200]) {
    requests.length = 0
    await exportButton.click()
    await status.waitFor()
    assert.deepEqual(requests, [hash], 'Fetch each linked photo once and skip unused reservations')
    if (photoStatus !== 200) {
      assert.match(await status.innerText(), /Export failed/)
      continue
    }
    assert.match(await status.innerText(), /Export ready/)
  }
  if (!downloads.length) await page.waitForEvent('download')
  assert.equal(downloads.length, 1)
  const [file] = downloads
  const backup = JSON.parse(readFileSync(await file.path(), 'utf8'))
  await file.delete()
  assert.deepEqual(backup, {
    version: 1,
    records: records.map(({ kind, data }) => ({ ...data, kind })),
    photos: { [hash]: 'data:image/webp;base64,' + photo.toString('base64') },
  })
  const releasePhoto = Promise.withResolvers()
  await page.route('**/storage/v1/object/photos/**', async (route) => {
    await releasePhoto.promise
    await route.fallback()
  })
  const pendingPhoto = page.waitForRequest('**/storage/v1/object/photos/**')
  await exportButton.click()
  const request = await pendingPhoto
  await page.getByText('Preparing your export…').waitFor()
  assert(await exportButton.isDisabled())
  const aborted = page.waitForEvent('requestfailed', (failed) => failed === request)
  await button('Sign out').click()
  await button('Get started').waitFor()
  releasePhoto.resolve()
  await aborted
  assert.equal(downloads.length, 1)
  assert.equal(await page.getByRole('alert').count(), 0)
  await button('Sign in').click()
  await button('Continue with GitHub').click()
  await button('Profile settings').click()
  await button('Delete account').click()
  const reauth = button('Sign in again with GitHub')
  const confirm = page.getByLabel('Type DELETE to confirm')
  await reauth.waitFor()
  assert.equal(await confirm.count(), 0)
  await page.keyboard.press('Escape')
  await button('Delete account').click()
  user.last_sign_in_at = new Date().toISOString()
  async function reauthenticate() {
    const returned = page.waitForResponse((r) => r.url().startsWith(db + '/auth/v1/token'))
    await reauth.click()
    await returned
    await button('Profile settings').click()
    await button('Delete account').click()
    assert.equal(await confirm.inputValue(), '')
  }
  await reauthenticate()
  assert.equal(deletions.length, 0)
  const erase = button('Permanently delete account')
  await confirm.fill('DELETE')
  await erase.click()
  await reauth.waitFor()
  await reauthenticate()
  assert.equal(deletions.length, 1)
  accountStatus = 503
  await confirm.fill('DELETE')
  await erase.click()
  await page.getByText(/could not confirm the account change/).waitFor()
  assert.equal(await reauth.count(), 0)
  accountStatus = 204
  await erase.click()
  await button('Get started').waitFor()
  assert.deepEqual(deletions, Array(3).fill({ action: 'delete' }))
  console.log('Simulated deletion passed for stale sign-in, cancel, new confirmation, 403, 503 and 204.')
  assert.deepEqual(errors, [])
  console.log(
    'GitHub simulation passed with PKCE, export retries, shared photo, interrupted upload and logout.',
  )
} finally {
  await browser.close()
}
