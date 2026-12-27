// Vite makes every VITE_ variable available to the browser. Check before serving or bundling.
const flag = /^(?:true|false)?$/
const publicValues: Record<string, RegExp> = {
  VITE_SUPABASE_URL: /^(?:https:\/\/[a-z0-9]+\.supabase\.co|http:\/\/(?:127\.0\.0\.1|localhost):\d+)?$/,
  VITE_SUPABASE_PUBLISHABLE_KEY: /^(?:sb_publishable_[\w-]+)?$/,
  VITE_SITE_URL: /^(?:https:\/\/[a-z0-9.-]+(?::\d+)?)?$/,
  VITE_ENABLE_GITHUB: flag,
  VITE_ENABLE_GOOGLE: flag,
  VITE_ENABLE_APPLE: flag,
  VITE_ENABLE_EMAIL: flag,
  VITE_BROWSER_OPTION: flag,
  VITE_DEVICE_ONLY: flag,
  VITE_EDGE_ACCOUNT: flag,
}

export function checkPublicEnv(env: Record<string, unknown>) {
  for (const [name, value] of Object.entries(env)) {
    if (!name.toUpperCase().startsWith('VITE_')) continue
    if (typeof value !== 'string' || !publicValues[name]?.test(value))
      throw Error('Unexpected browser configuration for ' + name + '. Keep secrets server-side.')
  }
}
