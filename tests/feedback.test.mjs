import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import worker, { owner } from '../ops/feedback/worker.mjs'

const site = 'https://yourverse-workspace.pages.dev'
const origin = 'https://worker.example'
const send = vi.fn(async () => ({ messageId: 'mail-1' }))
const limit = vi.fn(async () => ({ success: true }))
function setup() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('ops/feedback/schema.sql', 'utf8'))
  function prepare(sql, params = []) {
    const statement = db.prepare(sql)
    return {
      bind: (...values) => prepare(sql, values),
      first: async () => statement.get(...params) ?? null,
      run: async () => statement.run(...params),
      all: async () => ({ results: statement.all(...params) }),
    }
  }
  const env = {
    DB: { prepare },
    EMAIL: { send },
    LIMIT: { limit },
    ADMIN_EMAIL: 'admin@example.com',
    RECIPIENT: 'feedback@example.com',
    TURNSTILE_SECRET: 'local',
    ISSUER: 'https://example.cloudflareaccess.com',
    AUDIENCE: 'feedback',
  }
  const tasks = []
  const context = { waitUntil: (task) => tasks.push(task) }
  const id = crypto.randomUUID()
  function post(message, from = site) {
    const body = JSON.stringify({ message, token: 'test', id })
    return worker.fetch(
      new Request(origin + '/feedback', {
        method: 'POST',
        body,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': String(body.length),
          Origin: from,
          'CF-Connecting-IP': '192.0.2.1',
        },
      }),
      env,
      context,
    )
  }
  const verify = (action) =>
    vi.stubGlobal('fetch', async () =>
      Response.json({ success: true, hostname: new URL(site).hostname, action }),
    )
  verify('feedback')
  return { db, env, tasks, post, context, verify }
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test('feedback requires the right origin and challenge with size and rate limits', async () => {
  const { post, verify, db } = setup()
  expect((await post('test', 'https://example.com')).status).toBe(403)
  expect((await post(' ')).status).toBe(400)
  expect((await post('X'.repeat(1501))).status).toBe(400)
  verify('email_login')
  expect((await post('test')).status).toBe(403)
  limit.mockResolvedValueOnce({ success: false })
  expect((await post('test')).status).toBe(429)
  expect(db.prepare('select * from feedback').all()).toHaveLength(0)
  expect(send).not.toHaveBeenCalled()
  db.close()
})
test('repeated submissions save once and send only to the owner', async () => {
  const { post, db, tasks, env } = setup()
  for (let i = 0; i < 2; i++) expect((await post('Nice work')).status).toBe(202)
  await Promise.all(tasks)
  expect(db.prepare('select email_id from feedback').all()).toEqual([{ email_id: 'mail-1' }])
  expect(send).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ to: env.RECIPIENT, text: expect.stringContaining('Nice work') }),
  )
  db.close()
})
test('retry delivers stored feedback after an email failure', async () => {
  const { post, db, tasks, env } = setup()
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  send.mockRejectedValueOnce(new Error('unavailable'))
  expect((await post('A suggestion')).status).toBe(202)
  await Promise.all(tasks)
  error.mockRestore()
  expect(db.prepare('select attempts,email_id from feedback').get()).toEqual({
    attempts: 1,
    email_id: null,
  })
  db.exec('update feedback set retry_at=0')
  await worker.scheduled({}, env)
  await worker.scheduled({}, env)
  expect(send).toHaveBeenCalledTimes(2)
  expect(db.prepare('select attempts,email_id from feedback').get()).toEqual({
    attempts: 2,
    email_id: 'mail-1',
  })
  db.close()
})
test('admin requires a signed, current Access assertion for the intended app and owner', async () => {
  const { env, db, context } = setup()
  const request = (jwt) =>
    new Request(origin + '/admin', { headers: { 'Cf-Access-Jwt-Assertion': jwt } })
  expect((await worker.fetch(request(''), env, context)).status).toBe(403)
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
  const key = await crypto.subtle.generateKey(
    { ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['sign', 'verify'],
  )
  const jwk = await crypto.subtle.exportKey('jwk', key.publicKey)
  vi.stubGlobal('fetch', async () => Response.json({ keys: [{ ...jwk, kid: 'test' }] }))
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  async function token(extra = {}) {
    const raw =
      encode({ alg: 'RS256', kid: 'test' }) +
      '.' +
      encode({
        iss: env.ISSUER,
        aud: [env.AUDIENCE],
        email: env.ADMIN_EMAIL,
        type: 'app',
        exp: now + 300,
        iat: now,
        ...extra,
      })
    const signed = await crypto.subtle.sign(algorithm, key.privateKey, new TextEncoder().encode(raw))
    return raw + '.' + Buffer.from(signed).toString('base64url')
  }
  for (const extra of [
    { exp: now - 1 },
    { email: 'other@example.com' },
    { email: env.RECIPIENT },
    { aud: ['other'] },
    { iss: 'other' },
    { type: 'service_auth' },
  ]) {
    expect(await owner(request(await token(extra)), env)).toBe(false)
  }
  db.exec("insert into feedback(request_id,message) values('test','<b>hello</b>')")
  const page = await worker.fetch(request(await token()), env, context)
  expect(page.status).toBe(200)
  expect(page.headers.get('Cache-Control')).toContain('no-store')
  expect(await page.text()).toContain('&lt;b&gt;hello&lt;/b&gt;')
  db.close()
})
