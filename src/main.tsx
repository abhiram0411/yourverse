import { lazy, Suspense, useRef, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import * as api from './api'
import { layoutKey } from './design/layout'
import { useElasticEdges } from './design/elastic'
import { Landing } from './design'
import { Modal } from './modal'
import { palettes, type Palette, type LandingProps } from './contract'
import './ui.css'
const Workspace = lazy(() => import('./workspace'))
const query = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: true, networkMode: 'always' } },
})
const media = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
if (!Object.hasOwn(palettes, root.dataset.palette ?? '')) root.dataset.palette = 'blue'
const callback =
  api.browserOption &&
  !api.device &&
  (new URLSearchParams(location.search).has('code') ||
    new URLSearchParams(location.search).has('error') ||
    new URLSearchParams(location.hash.slice(1)).has('error'))
function App() {
  const nav = useNavigate()
  const [returning, setReturning] = useState(callback)
  const channel = useRef<BroadcastChannel | null>(null)
  const [dark, theme] = useState(root.dataset.theme === 'dark')
  const [palette, setPalette] = useState(root.dataset.palette as Palette)
  const [preference, motion] = useState(root.dataset.preference ?? 'balanced')
  const [os, system] = useState(media.matches)
  const [error, report] = useState('')
  const [busy, wait] = useState(false)
  const [legal, show] = useState<'Privacy' | 'Terms'>()
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['workspace'], queryFn: api.read })
  useEffect(() => {
    const sync = () => system(media.matches)
    media.addEventListener('change', sync)
    if (api.device || !('BroadcastChannel' in window))
      return () => media.removeEventListener('change', sync)
    const tab = (channel.current = new BroadcastChannel('vyra-session'))
    tab.onmessage = () => {
      query.clear()
      location.reload()
    }
    return () => {
      media.removeEventListener('change', sync)
      tab.close()
    }
  }, [])
  function appearance(key: 'motion' | 'theme' | 'palette', value: string) {
    root.dataset[key] = value
    try {
      localStorage.setItem('vyra-' + key, value)
    } catch {
      report('Appearance will reset when you leave.')
    }
  }
  const effective = os ? 'reduced' : preference
  useElasticEdges(effective)
  useEffect(() => {
    root.dataset.motion = effective
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim())
  }, [effective, dark, palette])
  const look = {
    palette,
    setPalette: (value: Palette) => {
      appearance('palette', value)
      setPalette(value)
    },
    // The non-blue palettes reverse the two saved colour roles.
    dark: palette === 'blue' ? dark : !dark,
    reduced: effective === 'reduced',
    toggleTheme: () => {
      appearance('theme', dark ? 'light' : 'dark')
      theme(!dark)
    },
  }
  async function reset() {
    await query.cancelQueries({ queryKey: ['workspace'] })
    query.setQueryData(['workspace'], { user: null })
    channel.current?.postMessage('changed')
    query.removeQueries({ queryKey: ['photo'] })
    await refetch()
  }
  const login: LandingProps['onAuth'] = async (...args) => {
    wait(true)
    report('')
    try {
      await api.auth(...args)
      if (api.device || api.local) {
        nav('/app', { replace: true })
        await reset()
      }
    } catch (e) {
      report((e as Error).message)
    } finally {
      wait(false)
    }
  }
  if (isPending)
    return (
      <main className="loading skeleton" role="status">
        <span>Opening YourVerse…</span>
        <i />
        <i />
        <i />
      </main>
    )
  if (!data && isError)
    return (
      <main className="loading">
        Workspace unavailable. Check your connection. <button onClick={() => refetch()}>Retry</button>
      </main>
    )
  return data?.user ? (
    <Suspense fallback={<p className="loading">Opening workspace…</p>}>
      <Workspace
        key={data.user.id}
        session={data}
        look={look}
        preference={preference}
        setMotion={(v) => {
          motion(v)
          appearance('motion', v)
          root.dataset.motion = os ? 'reduced' : v
        }}
        logout={async (password?: string) => {
          await api.end(data.user!.id, password)
          const profile = data.records?.find((r) => r.kind === 'profiles')
          if (password !== undefined && profile) {
            try {
              localStorage.removeItem(
                layoutKey(api.device ? 'device' : api.local ? 'local' : 'hosted', profile.id),
              )
            } catch {
              /* Do not interrupt logout if browser preferences are unavailable. */
            }
          }
          setReturning(false)
          if (api.device && api.browserOption) {
            location.replace('/')
            return
          }
          nav('/', { replace: true })
          await reset()
        }}
      />
    </Suspense>
  ) : (
    <>
      <Landing
        {...look}
        local={api.local}
        busy={busy}
        error={
          error ||
          (returning ? 'Cloud sign-in did not finish. Try signing in again or use this browser.' : '')
        }
        onAuth={login}
        legal={show}
      />
      {legal && (
        <Modal title={legal} close={() => show(undefined)}>
          {api.device ? (
            <p>
              {legal === 'Privacy'
                ? 'Your entries and photos stay in this browser profile. They are not sent to YourVerse or AI providers. Cloudflare serves the app and processes web requests. Closing your workspace does not lock it. Settings lets you export or permanently clear the stored entries and photos.'
                : 'This is a single-browser preview. Use a personal browser and avoid sensitive records. Clearing browser data or using private browsing can erase entries. Export backups regularly. Reminders work while the app is open.'}
            </p>
          ) : legal === 'Privacy' ? (
            <>
              {api.browserOption && (
                <p>
                  “Use this browser” stores records and photos only in this browser profile. Anyone with
                  access to it can reopen the workspace. Export a backup before clearing site data. No
                  entries move between browser and cloud workspaces.
                </p>
              )}
              <p>
                Your account stores the entries and optimized photos you choose to save. Image cleanup
                and text recognition run in this browser. We do not use advertising trackers or send your
                records to an AI service.
              </p>
              <p>
                {api.local
                  ? 'This private development instance stores data on the cloud development machine. Use test data and a unique test password. Data may disappear when the machine is removed.'
                  : 'Hosted accounts use Supabase for sign-in and storage and Cloudflare for delivery.'}
              </p>
              <p>
                Export or permanently delete your workspace in Settings. Sign out on shared devices.
                Appearance preferences stay on the device.
              </p>
            </>
          ) : (
            <>
              <p>
                YourVerse is an invitation-only prototype. Use only material you have permission to
                store. Keep independent backups and avoid sensitive documents or banking credentials.
              </p>
              <p>
                Wellness and budget calculations are for personal record keeping. Check your entries and
                any automated suggestions. Reminders work in the app and delivery is not guaranteed.
              </p>
            </>
          )}
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={query}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
