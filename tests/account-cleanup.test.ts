import { beforeEach, expect, it, vi } from 'vitest'
import { onRequest } from '../functions/api/account'

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  deleteUser: vi.fn(),
  list: vi.fn(),
  remove: vi.fn(),
  storageFrom: vi.fn(),
  from: vi.fn(),
}))
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: mocks.getUser, admin: { deleteUser: mocks.deleteUser } },
    storage: { from: mocks.storageFrom },
    from: mocks.from,
  }),
}))

const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const origin = 'https://example.test'
const env = { SITE_ORIGIN: origin, SUPABASE_URL: 'https://example.invalid', SUPABASE_SECRET_KEY: 'fixture' }
const now = () => Math.floor(Date.now() / 1000)
const photo = (i: number) => ({ id: 'photo-' + i, name: i.toString(16).padStart(64, '0') })
async function submit(timestamp = now()) {
  const token = 'x.' + btoa(JSON.stringify({ amr: [{ method: 'oauth', timestamp }] })) + '.x'
  return (await onRequest({
    request: new Request(origin + '/api/account', {
      method: 'POST',
      headers: { Origin: origin, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete' }),
    }),
    env,
  })).status
}
beforeEach(() => {
  vi.resetAllMocks()
  mocks.getUser.mockResolvedValue({ data: { user: { id: owner } }, error: null })
  mocks.storageFrom.mockReturnValue({ list: mocks.list, remove: mocks.remove })
  mocks.remove.mockResolvedValue({ error: null })
  mocks.deleteUser.mockResolvedValue({ error: null })
  mocks.from.mockImplementation(() => { throw Error('A deletion must enumerate actual files') })
})
it('cleans all owner files including unreserved photos in bounded batches, before deleting the account', async () => {
  const first = Array.from({ length: 100 }, (_, i) => photo(i + 1))
  const orphan = photo(101)
  mocks.list.mockResolvedValueOnce({ data: first, error: null })
    .mockResolvedValueOnce({ data: [orphan], error: null })
    .mockResolvedValueOnce({ data: [], error: null })
  expect(await submit()).toBe(204)
  expect(mocks.storageFrom).toHaveBeenCalledExactlyOnceWith('photos')
  expect(mocks.list).toHaveBeenCalledTimes(3)
  for (const [prefix, options] of mocks.list.mock.calls) {
    expect(prefix).toBe(owner)
    expect(options).toEqual({ limit: 100, offset: 0, sortBy: { column: 'name', order: 'asc' } })
  }
  expect(mocks.remove).toHaveBeenNthCalledWith(1, first.map((f) => owner + '/' + f.name))
  expect(mocks.remove).toHaveBeenNthCalledWith(2, [owner + '/' + orphan.name])
  expect(mocks.from).not.toHaveBeenCalled()
  expect(mocks.deleteUser).toHaveBeenCalledExactlyOnceWith(owner)
  expect(mocks.deleteUser.mock.invocationCallOrder[0]).toBeGreaterThan(mocks.list.mock.invocationCallOrder[2])
})
it('does not delete an account when enumeration fails or a storage operation is interrupted', async () => {
  mocks.list.mockResolvedValueOnce({ data: null, error: { message: 'fixture' } })
  expect(await submit()).toBe(503)
  expect(mocks.remove).not.toHaveBeenCalled()
  mocks.list.mockResolvedValueOnce({ data: [photo(1)], error: null })
  mocks.remove.mockResolvedValueOnce({ error: { message: 'fixture' } })
  expect(await submit()).toBe(503)
  expect(mocks.deleteUser).not.toHaveBeenCalled()
})
it('does not follow folders or unexpected file names', async () => {
  for (const file of [{ id: null, name: 'folder' }, { id: 'file', name: '../outside' }]) {
    mocks.list.mockResolvedValueOnce({ data: [file], error: null })
    expect(await submit()).toBe(503)
  }
  expect(mocks.remove).not.toHaveBeenCalled()
  expect(mocks.deleteUser).not.toHaveBeenCalled()
})
it('bounds cleanup even if listing never changes', async () => {
  mocks.list.mockResolvedValue({ data: [photo(1)], error: null })
  expect(await submit()).toBe(503)
  expect(mocks.list).toHaveBeenCalledTimes(11)
  expect(mocks.remove).toHaveBeenCalledTimes(10)
  expect(mocks.deleteUser).not.toHaveBeenCalled()
})
it('requires a verified user and fresh OAuth before touching storage', async () => {
  expect(await submit(now() - 301)).toBe(403)
  mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: { message: 'fixture' } })
  expect(await submit()).toBe(401)
  expect(mocks.storageFrom).not.toHaveBeenCalled()
  expect(mocks.deleteUser).not.toHaveBeenCalled()
})
