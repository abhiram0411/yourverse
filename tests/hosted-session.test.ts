import { createClient } from '@supabase/supabase-js'
import { expect, it, vi } from 'vitest'
import { anonymousHomepage, hostedSessionKey } from '../src/hosted-session'

const url = 'https://testproject.supabase.co'
const route = { pathname: '/', search: '', hash: '' }
const key = hostedSessionKey(url)
const storage = (values: Record<string, string> = {}) => ({
  getItem: (name: string) => values[name] ?? null,
})

it('uses the same session key as the locked SDK', async () => {
  const fetch = vi.fn(async () => {
    throw Error('Unexpected network call')
  })
  const client = createClient(url, 'test-key', {
    global: { fetch },
    auth: {
      autoRefreshToken: false,
      persistSession: true,
      detectSessionInUrl: false,
      storage: { ...storage(), setItem: vi.fn(), removeItem: vi.fn() },
    },
  })
  await client.auth.getSession()
  expect(Reflect.get(client.auth, 'storageKey')).toBe(key)
  expect(fetch).not.toHaveBeenCalled()
})

it('skips the hosted SDK only for a fresh homepage with no stored session or verifier', () => {
  expect(anonymousHomepage(url, route, storage())).toBe(true)
  expect(anonymousHomepage(url, route, storage({ [key]: 'dummy' }))).toBe(false)
  expect(anonymousHomepage(url, route, storage({ [key + '-code-verifier']: 'dummy' }))).toBe(false)
  expect(anonymousHomepage(url, { ...route, pathname: '/app' }, storage())).toBe(false)
  expect(anonymousHomepage(url, { ...route, search: '?code=fixture' }, storage())).toBe(false)
  expect(anonymousHomepage(url, { ...route, hash: '#error=fixture' }, storage())).toBe(false)
  expect(anonymousHomepage(undefined, route, storage())).toBe(false)
  expect(anonymousHomepage(url, route, { getItem: () => { throw Error('Unavailable') } })).toBe(false)
})
