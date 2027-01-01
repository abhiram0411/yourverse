const site = 'https://yourverse-workspace.pages.dev'
const common = {
  'Cache-Control': 'private, no-store',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
}
const cors = {
  ...common,
  'Access-Control-Allow-Origin': site,
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST',
  Vary: 'Origin',
}
function response(status) {
  return new Response(null, { status, headers: cors })
}
function decode(part) {
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
}
// Access supplies this context on authenticated requests directly to a Worker.
export async function owner(request, env, access) {
  const ownerEmail = env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!ownerEmail || !env.AUDIENCE || !env.ISSUER) return false
  if (access) {
    if (access.aud !== env.AUDIENCE) return false
    const identity = await access.getIdentity()
    if (identity?.email) return identity.email.trim().toLowerCase() === ownerEmail
  }
  // Retain signed assertion verification for environments without the identity API.
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion')
  if (!jwt || jwt.length > 16000) return false
  try {
    const parts = jwt.split('.')
    if (parts.length !== 3) return false
    const [header, payload, signature] = parts
    const read = (part) => JSON.parse(new TextDecoder().decode(decode(part)))
    const { alg, kid } = read(header)
    if (alg !== 'RS256' || !kid) return false
    const keys = await fetch(env.ISSUER + '/cdn-cgi/access/certs', {
      redirect: 'error',
      signal: AbortSignal.timeout(5e3),
    })
    if (!keys.ok) return false
    const { keys: jwks } = await keys.json()
    const jwk = jwks.find((key2) => key2.kid === kid && key2.kty === 'RSA')
    if (!jwk) return false
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const signed = new TextEncoder().encode(header + '.' + payload)
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode(signature), signed))) return false
    const claims = read(payload)
    const now = Date.now() / 1000
    return (
      claims.iss === env.ISSUER &&
      claims.type === 'app' &&
      Array.isArray(claims.aud) &&
      claims.aud.includes(env.AUDIENCE) &&
      Number.isFinite(claims.exp) &&
      claims.exp > now &&
      Number.isFinite(claims.iat) &&
      claims.iat <= now + 30 &&
      (claims.nbf == null || (Number.isFinite(claims.nbf) && claims.nbf <= now)) &&
      typeof claims.email === 'string' &&
      claims.email.trim().toLowerCase() === ownerEmail
    )
  } catch {
    return false
  }
}
function escapeText(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
const htmlHeaders = { ...common, 'Content-Type': 'text/html; charset=utf-8' }
function problem(status) {
  const denied = status === 403
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>YourVerse | Feedback</title><style>body{max-width:32rem;margin:12vh auto;padding:1rem;font:1rem/1.6 system-ui;color-scheme:light dark}</style>
    <main><h1>${denied ? 'Sign in again' : 'Feedback is temporarily unavailable'}</h1>
    <p>${denied ? 'Sign out of Cloudflare Access, then use the owner account to reopen the feedback panel.' : 'Please try again in a moment.'}</p>
    ${denied ? '<a href="/cdn-cgi/access/logout">Sign out of Access</a> · ' : ''}<a href="/admin">Try again</a></main></html>`,
    { status, headers: htmlHeaders },
  )
}
async function inbox(request, env, access) {
  if (!(await owner(request, env, access))) return problem(403)
  const before = Number(new URL(request.url).searchParams.get('before')) || Number.MAX_SAFE_INTEGER
  const { results } = await env.DB.prepare(
    'SELECT id, display_name, message, created, attempts, email_id FROM feedback WHERE id < ? ORDER BY id DESC LIMIT 26',
  )
    .bind(before)
    .all()
  const rows = results.slice(0, 25).map((row) => {
    const time = new Date(row.created * 1000).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
    const status = row.email_id
      ? 'Email accepted'
      : row.attempts >= 3
        ? 'Check mail delivery'
        : 'Email pending'
    return `<article><small>#${row.id} &middot; ${time} IST &middot; ${status}</small><h2><bdi>${escapeText(row.display_name || 'Name unavailable')}</bdi></h2><p>${escapeText(row.message)}</p></article>`
  })
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>YourVerse | Feedback inbox</title><style>
    :root{color-scheme:light dark}body{max-width:44rem;margin:4rem auto;padding:0 1rem;font:1rem/1.55 system-ui}
    h2{font-size:1.08rem;margin-bottom:0;overflow-wrap:anywhere}article{border-top:1px solid #8887;padding:1.25rem 0}p{white-space:pre-wrap;overflow-wrap:anywhere}small{opacity:.8}
    a{color:inherit;margin-right:1rem}header{margin-bottom:2rem}
    </style><header><strong>YourVerse / Admin</strong><h1>Feedback inbox</h1><a href="/admin">Latest</a>
    <a href="/cdn-cgi/access/logout">Sign out</a></header><main>${rows.join('') || 'No messages yet.'}</main>
    ${results.length > 25 ? '<a href="/admin?before=' + results[24].id + '">Older messages</a>' : ''}</html>`,
    { headers: htmlHeaders },
  )
}
// Claim each message before sending so cron cannot race a live submission.
export async function deliver(env, id) {
  const row = await env.DB.prepare(
    'UPDATE feedback SET attempts=attempts+1, retry_at=unixepoch()+600 WHERE id=? AND email_id IS NULL AND attempts<3 AND retry_at<=unixepoch() RETURNING message, display_name',
  )
    .bind(id)
    .first()
  if (!row) return
  const { messageId } = await env.EMAIL.send({
    from: 'yourverse@notifications.abhiramdasari.tech',
    to: env.RECIPIENT,
    subject: 'YourVerse feedback #' + id,
    text:
      'YourVerse feedback. Treat names and links as unverified.\nDisplay name: ' +
      (row.display_name || 'Name unavailable') +
      '\n\n' +
      row.message,
  })
  await env.DB.prepare('UPDATE feedback SET email_id=? WHERE id=?').bind(messageId, id).run()
}
async function submit(request, env, wait) {
  if (request.headers.get('Origin') !== site) return response(403)
  if (request.method === 'OPTIONS') return response(204)
  if (request.method !== 'POST') return response(405)
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return response(415)
  const size = Number(request.headers.get('Content-Length'))
  if (!size || size > 14e3 || request.headers.has('Content-Encoding')) return response(413)
  const ip = request.headers.get('CF-Connecting-IP')
  if (!ip || !env.TURNSTILE_SECRET) return response(503)
  if (!(await env.LIMIT.limit({ key: ip })).success) return response(429)
  const body = await request.json().catch(() => null)
  if (
    !body ||
    (body.displayName !== undefined &&
      (typeof body.displayName !== 'string' ||
        !body.displayName.trim() ||
        body.displayName.length > 200 ||
        /[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u.test(body.displayName))) ||
    typeof body.message !== 'string' ||
    !body.message.trim() ||
    body.message.length > 1500 ||
    body.message.includes('\0') ||
    typeof body.id !== 'string' ||
    !/^[a-f0-9-]{36}$/.test(body.id) ||
    typeof body.token !== 'string' ||
    !body.token ||
    body.token.length > 2048
  )
    return response(400)
  const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: body.token, remoteip: ip }),
    signal: AbortSignal.timeout(8e3),
    redirect: 'error',
  })
  if (!check.ok) return response(503)
  const result = await check.json()
  if (!result.success || result.hostname !== new URL(site).hostname || result.action !== 'feedback')
    return response(403)
  const displayName = body.displayName?.trim() || null
  const saved = await env.DB.prepare(
    `INSERT INTO feedback(request_id,message,display_name)
    SELECT ?,?,? WHERE (SELECT count(*) FROM feedback WHERE created>=unixepoch()-86400)<50
    ON CONFLICT(request_id) DO NOTHING RETURNING id`,
  )
    .bind(body.id, body.message.trim(), displayName)
    .first()
  if (!saved) {
    const existing = await env.DB.prepare(
      'SELECT id FROM feedback WHERE request_id=? AND message=? AND display_name IS ?',
    )
      .bind(body.id, body.message.trim(), displayName)
      .first()
    return response(existing ? 202 : 429)
  }
  wait(deliver(env, saved.id).catch(() => console.error('Feedback email pending', saved.id)))
  return response(202)
}
export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname
    try {
      if (path === '/admin/' && request.method === 'GET')
        return Response.redirect(new URL('/admin', request.url), 302)
      if (path === '/admin' && request.method === 'GET') return await inbox(request, env, ctx.access)
      if (path === '/feedback') return await submit(request, env, (task) => ctx.waitUntil(task))
      return new Response(null, { status: 404, headers: common })
    } catch {
      return path === '/admin' ? problem(503) : response(503)
    }
  },
  async scheduled(_event, env) {
    const { results } = await env.DB.prepare(
      'SELECT id FROM feedback WHERE email_id IS NULL AND attempts<3 AND retry_at<=unixepoch() ORDER BY id LIMIT 5',
    ).all()
    for (const row of results)
      await deliver(env, row.id).catch(() => console.error('Feedback email pending', row.id))
  },
}
