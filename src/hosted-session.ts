// Match the Supabase project's default persisted session key. The contract is
// tested against the locked SDK, so existing sessions retain their storage.
export function hostedSessionKey(url: string) {
  return 'sb-' + new URL(url).hostname.split('.')[0] + '-auth-token'
}

export function anonymousHomepage(
  url: string | undefined,
  route: Pick<Location, 'pathname' | 'search' | 'hash'>,
  storage: Pick<Storage, 'getItem'>,
) {
  if (!url || route.pathname !== '/' || route.search || route.hash) return false
  try {
    const key = hostedSessionKey(url)
    return storage.getItem(key) === null && storage.getItem(key + '-code-verifier') === null
  } catch {
    return false
  }
}
