import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { selectRelease } from './select-release.ts'

const repository = 'jensen-org/releases'
const from = process.argv[2]

async function feed(): Promise<unknown> {
  if (from) return JSON.parse(readFileSync(from, 'utf8'))
  const token = process.env.GITHUB_TOKEN
  const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=100`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'jensen-site', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  if (!response.ok) throw new Error(`GitHub releases lookup failed with ${response.status} ${response.statusText}`)
  return response.json()
}

mkdirSync(new URL('../data/', import.meta.url), { recursive: true })
writeFileSync(new URL('../data/release.json', import.meta.url), `${JSON.stringify(selectRelease(await feed()), null, 2)}\n`)
