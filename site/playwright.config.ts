import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: process.env.SITE_URL ?? 'http://127.0.0.1:8787' },
  webServer: process.env.SITE_URL ? undefined : { command: 'bunx wrangler dev --port 8787 --ip 127.0.0.1', url: 'http://127.0.0.1:8787', reuseExistingServer: false },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone-webkit', use: { ...devices['iPhone 14'] } },
    { name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] } },
    { name: 'tablet-webkit', use: { ...devices['iPad (gen 7)'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1920, height: 1080 } } },
  ],
})
