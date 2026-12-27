const root = document.documentElement
let preference = navigator.hardwareConcurrency <= 2 ? 'subtle' : 'balanced'
root.dataset.theme = 'light'
try {
  if (localStorage.getItem('vyra-theme') === 'dark') root.dataset.theme = 'dark'
  const palette = localStorage.getItem('vyra-palette')
  if (palette) root.dataset.palette = palette
  const saved = localStorage.getItem('vyra-motion')
  if (saved === 'reduce') preference = 'reduced'
  else if (saved === 'full') preference = 'balanced'
  else if (['balanced', 'cinematic', 'subtle', 'reduced'].includes(saved)) preference = saved
} catch {
  /* Private mode can disable storage. */
}
root.dataset.preference = preference
root.dataset.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : preference
document
  .querySelector('meta[name="theme-color"]')
  ?.setAttribute('content', root.dataset.theme === 'dark' ? '#070f20' : '#f5f9ff')
if (location.pathname.startsWith('/app')) {
  const m = document.createElement('meta')
  m.name = 'robots'
  m.content = 'noindex'
  document.head.append(m)
}
