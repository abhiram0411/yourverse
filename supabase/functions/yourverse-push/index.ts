// This endpoint accepts only the scheduler credential. It never accepts a destination from HTTP.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import webpush from 'npm:web-push@3.6.7'
import { timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'

const secret = Deno.env.get('PHONE_DISPATCH_SECRET') || ''
const hosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'])
type Job = {
  job: string
  details: { endpoint: string; keys: { auth: string; p256dh: string } }
  signal: 'due' | 'rest' | 'expired'
}

async function send({ details, signal }: Job) {
  if (signal === 'expired') return 'done'
  const url = new URL(details.endpoint)
  if (url.protocol !== 'https:' || url.port || url.username || url.password || !hosts.has(url.hostname))
    return 'remove'
  const request = webpush.generateRequestDetails(details, JSON.stringify({ signal }), {
    TTL: signal === 'rest' ? 45 : 600,
    urgency: 'high',
    vapidDetails: {
      subject: Deno.env.get('PHONE_SUBJECT')!,
      publicKey: Deno.env.get('PHONE_PUBLIC_KEY')!,
      privateKey: Deno.env.get('PHONE_PRIVATE_KEY')!,
    },
  })
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers)) {
    if (key.toLowerCase() !== 'content-length') headers.set(key, String(value))
  }
  const result = await fetch(url, {
    method: 'POST',
    headers,
    body: new Uint8Array(request.body),
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  })
  await result.body?.cancel()
  if (result.status === 404 || result.status === 410) return 'remove'
  return result.ok ? 'done' : 'retry'
}

Deno.serve(async (request) => {
  const supplied = Buffer.from(request.headers.get('x-dispatch-key') || '')
  const expected = Buffer.from(secret)
  if (
    request.method !== 'POST' ||
    expected.length < 32 ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return new Response(null, { status: 403 })
  const client = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  const { data, error } = await client.rpc('claim_phone')
  if (error) return new Response(null, { status: 503 })
  const jobs = data as Job[]
  let failed = false
  for (let i = 0; i < jobs.length; i += 10) {
    await Promise.all(
      jobs.slice(i, i + 10).map(async (item) => {
        try {
          const status = await send(item)
          if (status === 'retry') {
            failed = true
            return
          }
          const result = await client.rpc('finish_phone', {
            job: item.job,
            expired: status === 'remove',
          })
          if (result.error) failed = true
        } catch {
          // Leave the lease for bounded retries. Never log subscription endpoints or keys.
          failed = true
        }
      }),
    )
  }
  return new Response(null, { status: failed ? 503 : 204 })
})
