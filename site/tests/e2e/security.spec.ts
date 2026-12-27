import { expect, test } from '@playwright/test'

const PROBES = [
  '/.env', '/.env.local', '/.env.production', '/.dev.vars', '/.git/config', '/.git/HEAD', '/.github/workflows/deploy.yml', '/.jensen/config/settings.json',
  '/wrangler.jsonc', '/package.json', '/bun.lock', '/tsconfig.json', '/vite.config.ts', '/src/main.ts', '/node_modules/vue/package.json',
  '/index.js.map', '/backup.zip', '/config.json', '/secrets.json', '/id_rsa', '/wp-login.php', '/admin', '/api/release',
]

test('probed secret paths do not exist', async ({ request }) => {
  for (const path of PROBES) expect((await request.get(path)).status(), path).toBe(404)
})

test('security headers and crawler files are served', async ({ request }) => {
  const headers = (await request.get('/')).headers()
  expect(headers['content-security-policy']).toContain("default-src 'self'")
  expect(headers['content-security-policy']).not.toContain("script-src 'self' 'unsafe")
  expect(headers['strict-transport-security']).toContain('preload')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['set-cookie']).toBeUndefined()
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://jensen-ide.com/sitemap.xml')
  expect(await (await request.get('/sitemap.xml')).text()).toContain('https://jensen-ide.com/manifesto')
  expect((await request.get('/.well-known/security.txt')).status()).toBe(200)
})
