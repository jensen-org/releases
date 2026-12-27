import { appendFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
writeFileSync(new URL('robots.txt', dist), 'User-agent: *\nDisallow: /\n')
appendFileSync(new URL('_headers', dist), '\n/*\n  X-Robots-Tag: noindex, nofollow\n')
