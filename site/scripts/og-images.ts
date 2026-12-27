import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const base = process.env.SITE_URL ?? 'http://127.0.0.1:8787'
const pages = { home: '/', demo: '/demo', manifesto: '/manifesto', blog: '/blog' }
const target = new URL('../public/og/', import.meta.url).pathname

mkdirSync(target, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const [name, path] of Object.entries(pages)) {
  const response = await page.goto(`${base}${path}`, { waitUntil: 'networkidle' })
  if (!response?.ok()) throw new Error(`${path} answered ${response?.status()}`)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(3000)
  await page.screenshot({ path: `${target}${name}.png` })
}
await browser.close()
