import { createClient } from '@supabase/supabase-js'
import { SignInRequired } from './api'
import type { Entry, Session } from './model'
import type { OAuthProvider } from './contract'
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const client = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
function db() {
  if (!client) throw Error('Hosted sign-in is not configured yet.')
  return client
}
function check(error: { message: string } | null) {
  if (error) throw Error('Could not access your workspace. Check your connection and sign in again.')
}
async function session() {
  const { data, error } = await db().auth.getSession()
  check(error)
  return data.session
}
export async function read(): Promise<Session> {
  if (!client) return { user: null }
  const s = await session()
  if (!s) return { user: null }
  const [rows, files] = await Promise.all([
    db().from('workspace').select('kind,data').order('updated', { ascending: false }).limit(500),
    db().from('media').select('hash,bytes'),
  ])
  check(rows.error)
  check(files.error)
  return {
    user: { id: s.user.id, email: s.user.email || '' },
    signedInAt: Date.parse(s.user.last_sign_in_at || '') || 0,
    records: (rows.data || []).map((r) => ({ ...r.data, kind: r.kind })),
    media: files.data || [],
  }
}
export async function requestEmailLink(email: string, captchaToken?: string) {
  const { error } = await db().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: location.origin + '/app', captchaToken },
  })
  if (error) throw Error('Email sign-in unavailable')
}
export async function oauth(provider: OAuthProvider) {
  if (import.meta.env.VITE_SITE_URL && location.origin !== import.meta.env.VITE_SITE_URL)
    throw Error('Open the official site to sign in.')
  check(
    (await db().auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + '/app' } }))
      .error,
  )
}
async function account(
  input: { action: 'discard'; hashes: string[] } | { action: 'delete'; userId: string },
) {
  const current = await session()
  if (!current || (input.action === 'delete' && current.user.id !== input.userId))
    throw new SignInRequired()
  const headers = { Authorization: 'Bearer ' + current.access_token }
  const body = input.action === 'delete' ? { action: 'delete' } : input
  let response: Response | undefined
  if (import.meta.env.VITE_EDGE_ACCOUNT === 'true') {
    const result = await db().functions.invoke('yourverse-account', { body, headers })
    response = result.response
  } else {
    response = await fetch('/api/account', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }
  if (response?.status === 401 || response?.status === 403) throw new SignInRequired()
  if (response?.status !== 204)
    throw Error('YourVerse could not confirm the account change. Check your connection and try again.')
}
export async function save(op: string, changes: Entry[], discard: string[]) {
  const { error } = await db().rpc('apply_changes', { op_id: op, changes })
  if (error)
    throw Error(
      error.code === 'P0001' ? error.message : 'Could not save. Check duplicate entries and links.',
    )
  if (discard.length) await account({ action: 'discard', hashes: discard }).catch(() => undefined)
}
export async function phonePublicKey(): Promise<string> {
  const { data, error } = await db().rpc('phone_key')
  check(error)
  if (typeof data !== 'string' || !/^[\w-]{87}$/.test(data)) throw Error('Background alerts unavailable')
  return data
}

export async function phoneConnected(sub: PushSubscription) {
  const { data, error } = await db().rpc('phone_connected', { device_endpoint: sub.endpoint })
  check(error)
  return data === true
}

export async function registerPush(owner: string, sub: PushSubscription) {
  if ((await session())?.user.id !== owner) throw new SignInRequired()
  check((await db().rpc('update_phone', { subscription: sub.toJSON(), disconnect: false })).error)
}

export async function stopPush(owner: string) {
  if (!('serviceWorker' in navigator)) return
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager?.getSubscription()
  if (!sub) return
  if ((await session())?.user.id !== owner) throw new SignInRequired()
  try {
    check((await db().rpc('update_phone', { subscription: sub.toJSON(), disconnect: true })).error)
  } finally {
    await sub.unsubscribe()
  }
}

export async function end(userId: string, remove: boolean) {
  await stopPush(userId).catch(() => {})
  if (remove) await account({ action: 'delete', userId })
  check((await db().auth.signOut({ scope: 'local' })).error)
}
export async function upload(src: string) {
  const blob = await (await fetch(src)).blob()
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('')
  const user = (await session())!.user
  check((await db().rpc('reserve_media', { key_hash: hash, size_bytes: blob.size })).error)
  const { error } = await db()
    .storage.from('photos')
    .upload(user.id + '/' + hash, blob, { contentType: 'image/webp', upsert: false })
  if (error && error.statusCode !== '409') check(error)
  return hash
}
export async function image(hash: string, signal?: AbortSignal): Promise<string> {
  const { data, error } = await db()
    .storage.from('photos')
    .download((await session())!.user.id + '/' + hash, {}, { signal })
  check(error)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(data!)
  })
}
