import type { Entry, Session } from './model'
import type { AuthAction } from './contract'
import { anonymousHomepage } from './hosted-session'
export const browserOption = import.meta.env.VITE_BROWSER_OPTION === 'true'
export const browserSession = 'vyra-device-open'
function hasLocalSession() {
  try {
    return sessionStorage.getItem(browserSession) === 'yes'
  } catch {
    return false
  }
}
// Pick a single data adapter for the lifetime of the document. Crossing this
// boundary always reloads the app so private records and query caches cannot mix.
export const device = import.meta.env.VITE_DEVICE_ONLY === 'true' || (browserOption && hasLocalSession())
const storage = () => import('./device')
export const local = !device && import.meta.env.DEV && !import.meta.env.VITE_SUPABASE_URL
const hostedLogin =
  !device &&
  !local &&
  import.meta.env.VITE_ENABLE_GITHUB === 'true' &&
  !!import.meta.env.VITE_SUPABASE_URL &&
  !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY &&
  import.meta.env.VITE_SITE_URL === location.origin
export const emailEnabled = hostedLogin && import.meta.env.VITE_ENABLE_EMAIL === 'true'
export const googleEnabled = hostedLogin && import.meta.env.VITE_ENABLE_GOOGLE === 'true'
export const appleEnabled = hostedLogin && import.meta.env.VITE_ENABLE_APPLE === 'true'
let hostedStarted = false
const hosted = () => {
  hostedStarted = true
  return import('./hosted')
}
function skipHostedRead() {
  if (hostedStarted) return false
  try {
    return anonymousHomepage(import.meta.env.VITE_SUPABASE_URL, location, localStorage)
  } catch {
    // Storage can be disabled entirely. Let the SDK manage that case.
    return false
  }
}
export async function requestEmailLink(email: string, captchaToken?: string) {
  if (!emailEnabled) throw Error('Email sign-in is unavailable.')
  await (await hosted()).requestEmailLink(email, captchaToken)
}
async function request<T>(body?: object): Promise<T> {
  const res = await fetch(
    '/api/local',
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' },
  )
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('Server unavailable. Check your connection.')
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Unable to complete this request.')
  return data
}
export const read = async (): Promise<Session> =>
  device
    ? (await storage()).read()
    : local
      ? request()
      : skipHostedRead()
        ? { user: null }
        : (await hosted()).read()
export async function auth(action: AuthAction, email?: string, password?: string) {
  if (device) return (await storage()).openDevice()
  if (action === 'browser' && browserOption) {
    await (await storage()).openDevice()
    location.replace('/app')
    return
  }
  if (local) await request({ action, email, password })
  else if (
    action === 'github' ||
    (action === 'google' && googleEnabled) ||
    (action === 'apple' && appleEnabled)
  )
    await (await hosted()).oauth(action)
}
export async function save(changes: Entry[], discard: string[] = [], op: string = crypto.randomUUID()) {
  if (device) return (await storage()).save(changes)
  if (local) await request({ action: 'save', changes, op, discard })
  else await (await hosted()).save(op, changes, discard)
}
export class SignInRequired extends Error {}
export async function end(userId: string, password?: string) {
  if (device) return (await storage()).end(password !== undefined)
  if (local) await request({ action: password === undefined ? 'logout' : 'delete', password })
  else await (await hosted()).end(userId, password !== undefined)
}
export async function upload(src: string) {
  if (device) return (await storage()).upload(src)
  return local
    ? (await request<{ hash: string }>({ action: 'upload', image: src.split(',')[1] })).hash
    : (await hosted()).upload(src)
}
export async function image(hash: string, signal?: AbortSignal) {
  if (device) return (await storage()).image(hash)
  return local
    ? (await request<{ image: string }>({ action: 'image', hash })).image
    : (await hosted()).image(hash, signal)
}
export function download(filename: string, data: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
