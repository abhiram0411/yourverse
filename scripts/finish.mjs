import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { loadEnv } from 'vite'
const { VITE_SUPABASE_URL, VITE_SITE_URL, VITE_TURNSTILE_SITE_KEY } = loadEnv('production', process.cwd())
const origin = (value) => {
  if (!value) return ''
  const u = new URL(value)
  if (u.protocol !== 'https:' || u.origin !== value) throw Error('Use a bare HTTPS origin')
  return u.origin
}
const db = origin(VITE_SUPABASE_URL)
const site = origin(VITE_SITE_URL)
const read = (file) => readFileSync('dist' + file)
// The production OCR worker resolves its binary relative to its own script.
copyFileSync(
  'node_modules/tesseract.js-core/tesseract-core-lstm.wasm',
  'dist/assets/tesseract-core-lstm.wasm',
)
const html = read('/index.html').toString()
const files = [
  '/icon.svg',
  '/icon-192.png',
  '/yourverse-tab-32.png',
  '/icon-512.png',
  '/manifest.webmanifest',
  '/theme.js',
  '/offline.html',
  ...Array.from(html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g), (match) => match[1]),
]
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(read(file))
writeFileSync(
  'dist/sw.js',
  'const version="yourverse-shell-' +
    hash.digest('hex').slice(0, 16) +
    '",files=' +
    JSON.stringify(files) +
    ';\n' +
    readFileSync('scripts/sw.js', 'utf8'),
)
const turnstile = VITE_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : ''
const turnstileFrame = turnstile ? '; frame-src' + turnstile : ''
const headers = [
  '/*',
  "  Content-Security-Policy: default-src 'self'; connect-src 'self' data: " +
    db +
    "; script-src 'self' 'wasm-unsafe-eval'" + turnstile + turnstileFrame + "; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: no-referrer',
  '  X-Frame-Options: DENY',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  '/app*',
  '  X-Robots-Tag: noindex, nofollow',
  '  Cache-Control: private, no-store',
  '/sw.js',
  '  Cache-Control: no-cache',
  '/assets/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '/assets/tesseract-core-lstm.wasm',
  '  Cache-Control: public, max-age=86400',
  '/assets/ocr/*',
  '  Cache-Control: public, max-age=86400',
]
if (site) {
  const landing = site + '/'
  const publicPaths = ['/', '/weekly-planner', '/calendar-planner', '/notes-organizer', '/workout-log', '/meal-log', '/expense-tracker', '/planner-without-account']
  const publicUrls = publicPaths.map((path) => site + path)
  const shareImage = site + '/design/share-card.jpg'
  const imageAlt = 'A blue dotted globe between the words Your and Verse'
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'YourVerse',
    url: landing,
    image: shareImage,
    inLanguage: 'en',
    description: 'A browser-based personal planner for tasks, calendar events, notes, workouts, meals, shopping, outfits and spending. Browser-only mode does not require an account.',
    mainEntity: {
      '@type': 'WebApplication',
      name: 'YourVerse',
      applicationCategory: 'ProductivityApplication',
      description: 'A browser-based personal planner for tasks, calendar events, notes, workouts, meals, shopping, outfits and spending. Browser-only mode does not require an account.',
      browserRequirements: 'Requires JavaScript and a modern web browser',
      url: landing,
      featureList: [
        'Daily planner',
        'Calendar',
        'Tasks',
        'Notes',
        'Workout tracking',
        'Meal tracking',
        'Expense tracking and monthly budgets',
        'Shopping and wardrobe',
        'Browser-only workspace without an account',
        'Workspace export',
      ],
    },
    publisher: {
      '@type': 'Organization',
      name: 'YourVerse',
      url: landing,
      logo: landing + 'icon-512.png',
    },
  }
  const metadata = [
    `<script type="application/ld+json">${JSON.stringify(website)}</script>`,
    ...(site === 'https://yourverse-workspace.pages.dev'
      ? ['<meta name="msvalidate.01" content="9A3F20B6CD0D70CD34758F73FC78A5F4" />']
      : []),
    `<link rel="canonical" href="${landing}" />`,
    `<meta property="og:url" content="${landing}" />`,
    `<meta property="og:image" content="${shareImage}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:secure_url" content="${shareImage}" />`,
    '<meta property="og:image:type" content="image/jpeg" />',
    `<meta property="og:image:alt" content="${imageAlt}" />`,
    `<meta name="twitter:image" content="${shareImage}" />`,
    `<meta name="twitter:image:alt" content="${imageAlt}" />`,
    '<meta name="robots" content="max-image-preview:large" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ]
  writeFileSync('dist/index.html', html.replace('</title>', '</title>\n' + metadata.join('\n')))
  writeFileSync(
    'dist/sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      publicUrls.map((url) => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>',
  )
  writeFileSync('dist/sitemap.txt', publicUrls.join('\n') + '\n')
  writeFileSync(
    'dist/robots.txt',
    read('/robots.txt') + 'Sitemap: ' + site + '/sitemap.xml\n' + 'Sitemap: ' + site + '/sitemap.txt\n',
  )
  for (const path of ['/sitemap.xml', '/sitemap.txt', '/robots.txt']) {
    headers.push(path, '  Cache-Control: no-cache')
  }
  if (site === 'https://yourverse-workspace.pages.dev') {
    const analyticsCsp = headers[1]
      .replace("script-src 'self'", "script-src 'self' https://static.cloudflareinsights.com")
      .replace("connect-src 'self'", "connect-src 'self' https://cloudflareinsights.com")
    for (const path of publicPaths) {
      headers.push(site + path, '  ! Content-Security-Policy', analyticsCsp, '  ! Referrer-Policy', '  Referrer-Policy: strict-origin')
    }
  }
} else headers.push('/*', '  X-Robots-Tag: noindex')
writeFileSync('dist/_headers', headers.join('\n') + '\n')
