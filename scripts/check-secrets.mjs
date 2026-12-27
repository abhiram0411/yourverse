import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const built = process.argv.includes('--dist')
const files = built
  ? readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
  : execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean)
if (!files.length) throw Error('No files to scan')
const problems = []
const credential =
  /(?:sb_secret_[\w-]{20,}|sbp_[a-f0-9]{40}|GOCSPX-[\w-]{20,}|gh[pousr]_\w{30,}|github_pat_\w{40,}|sk-(?:proj-)?[\w-]{40,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|eyJhbGciOi[A-Za-z0-9_-]+\.[\w-]{15,}\.[\w-]{20,})/
for (const file of files) {
  if (/(^|[\\/])\.env(\.|$)/.test(file) && (built || !file.endsWith('.env.example'))) problems.push(file)
  else if (credential.test(readFileSync(file, 'utf8'))) problems.push(file)
}
if (problems.length) throw Error('Review possible credentials in ' + problems.join(', '))
console.log('Checked ' + files.length + ' paths for environment files and common credential patterns.')
