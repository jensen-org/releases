import { readdirSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const root = new URL('../dist/', import.meta.url).pathname
const allowed = new Set(['.html', '.js', '.css', '.woff', '.woff2', '.png', '.svg', '.ico', '.webp', '.txt', '.xml', '.webmanifest', '.md'])
const forbidden = /(^|\/)(\.(?!well-known(\/|$))|wrangler|package(-lock)?\.json|tsconfig|bun\.lock)|\.(env|map|pem|key|asc|toml|ya?ml)$/i

const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => !entry.isDirectory())
  .map((entry) => relative(root, join(entry.parentPath, entry.name)))

const rejected = files.filter((file) => forbidden.test(file) || (file !== '_headers' && !allowed.has(extname(file))))

if (!files.includes('index.html')) throw new Error('dist has no index.html')
if (rejected.length) throw new Error(`dist holds files that must not be published:\n${rejected.join('\n')}`)
