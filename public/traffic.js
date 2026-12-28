// Public Cloudflare Web Analytics identifier, never an administrative credential.
// Ignore query strings, authentication callbacks, preview hosts and private routes.
(() => {
  if (
    location.origin !== 'https://yourverse-workspace.pages.dev' ||
    !['/', '/weekly-planner', '/calendar-planner', '/notes-organizer', '/workout-log', '/meal-log', '/expense-tracker', '/planner-without-account'].includes(location.pathname) ||
    location.search ||
    location.hash ||
    document.querySelector('script[data-cf-beacon]')
  ) return

  const beacon = document.createElement('script')
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  beacon.async = true
  beacon.dataset.cfBeacon = JSON.stringify({ token: 'd3fb1c7ac2ff4633a47d4ff0b472a501', spa: false })
  document.head.append(beacon)
})()
