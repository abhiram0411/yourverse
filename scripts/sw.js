// This allowlist contains public shell assets only. Never cache authenticated navigation or API responses.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => /^(?:yourverse|vyra)-shell-/.test(key) && key !== version)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/'))
    return
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await caches.open(version)).match('/offline.html')),
    )
  } else if (!url.search && files.includes(url.pathname)) {
    event.respondWith(
      caches.open(version).then(async (cache) => (await cache.match(request)) || fetch(request)),
    )
  }
})

// Only two generic, encrypted signals are accepted. No remote URL or text is rendered.
self.addEventListener('push', (event) => {
  let signal
  try {
    signal = event.data?.json()?.signal
  } catch {
    return
  }
  if (!['rest', 'due'].includes(signal)) return
  const rest = signal === 'rest'
  const tag = rest ? 'yourverse-rest' : 'yourverse-due'
  event.waitUntil(
    (async () => {
      const existing = await self.registration.getNotifications({ tag })
      if (existing.some((n) => Date.now() - n.timestamp < 15000)) return
      await self.registration.showNotification('YourVerse', {
        body: rest ? 'Rest complete. Time for your next set.' : 'You have a reminder in your workspace.',
        tag,
        icon: '/icon-192.png',
        data: { route: rest ? 'fitness' : 'calendar' },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const route = event.notification.data?.route
  const path = route === 'fitness' ? '/app/fitness' : route === 'calendar' ? '/app/calendar' : '/app'
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const workspace = windows.find((client) => {
        const url = new URL(client.url)
        return (
          url.origin === location.origin && (url.pathname === '/app' || url.pathname.startsWith('/app/'))
        )
      })
      // Do not navigate away from an unsaved form in an existing window.
      if (workspace) {
        await workspace.focus()
        workspace.postMessage({ type: 'open-reminder', path })
      } else await self.clients.openWindow(path)
    })(),
  )
})
