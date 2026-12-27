import { expect, test } from 'vitest'
import { checkPublicEnv } from '../scripts/public-env'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('allow public settings and ignore server-only variables', () => {
  checkPublicEnv({
    VITE_SITE_URL: 'https://yourverse-workspace.pages.dev',
    VITE_SUPABASE_URL: 'https://example.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
    VITE_ENABLE_GITHUB: 'true',
    VITE_DEVICE_ONLY: '',
    SUPABASE_SECRET_KEY: 'server-only',
    DEV: true,
  })
})

test.each([
  'VITE_OPENAI_API_KEY',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
  'VITE_ENABLE_GOOGLE',
  'VITE_SITE_URL',
])('reject private values in %s without printing them', (name) => {
  expect(() => checkPublicEnv({ [name]: 'private-value' })).toThrow(
    new Error('Unexpected browser configuration for ' + name + '. Keep secrets server-side.'),
  )
})

test('scan nested build files and hidden environment files before release', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'yourverse-public-'))
  const scan = () =>
    execFileSync(process.execPath, [resolve('scripts/check-secrets.mjs'), '--dist'], {
      cwd,
      stdio: 'pipe',
    })
  try {
    mkdirSync(join(cwd, 'dist/assets'), { recursive: true })
    const bundle = join(cwd, 'dist/assets/app.js')
    for (const prefix of ['sk-proj-', 'sb_secret_', 'GOCSPX-', 'sbp_']) {
      writeFileSync(bundle, prefix + 'a'.repeat(48))
      expect(scan).toThrow(/app\.js/)
    }
    writeFileSync(bundle, 'sb_publishable_fixture')
    expect(scan).not.toThrow()
    writeFileSync(join(cwd, 'dist/.env.local'), 'PRIVATE_VALUE=test')
    expect(scan).toThrow(/\.env\.local/)
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
