// This endpoint accepts only the scheduler credential. It never accepts a destination from HTTP.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import webpush from 'npm:web-push@3.6.7'
type SigningKeys = { publicKey: string; privateKey: string }
const hosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'])
type Job = {
  job: string
  details: { endpoint: string; keys: { auth: string; p256dh: string } }
  signal: 'due' | 'rest' | 'expired'
}

async function send({ details, signal }: Job, keys: SigningKeys) {
  if (signal === 'expired') return 'done'
  const url = new URL(details.endpoint)
  if (url.protocol !== 'https:' || url.port || url.username || url.password || !hosts.has(url.hostname))
    return 'remove'
  const request = webpush.generateRequestDetails(details, JSON.stringify({ signal }), {
    TTL: signal === 'rest' ? 45 : 600,
    urgency: 'high',
    vapidDetails: {
      subject: 'https://yourverse-workspace.pages.dev/privacy',
      ...keys,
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
  const ticket = request.headers.get('x-dispatch-ticket') || ''
  if (request.method !== 'POST' || !/^[a-f0-9]{64}$/.test(ticket))
    return new Response(null, { status: 403 })
  const client = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  // Only the scheduler can issue tickets. Redeeming one consumes it atomically.
  const access = await client.rpc('redeem_phone_dispatch', { ticket })
  if (access.error || !access.data) return new Response(null, { status: 403 })
  const keys: SigningKeys = access.data
  if (!keys.publicKey) {
    // Generate once inside the server runtime. Keep the private key in Vault.
    const pair = webpush.generateVAPIDKeys()
    const stored = await client.rpc('bind_phone_signer', {
      pub: pair.publicKey,
      priv: pair.privateKey,
    })
    if (stored.error) return new Response(null, { status: 503 })
    return new Response(null, { status: 204 })
  }
  const { data, error } = await client.rpc('claim_phone')
  if (error) return new Response(null, { status: 503 })
  const jobs = data as Job[]
  let failed = false
  for (let i = 0; i < jobs.length; i += 10) {
    await Promise.all(
      jobs.slice(i, i + 10).map(async (item) => {
        try {
          const status = await send(item, keys)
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
