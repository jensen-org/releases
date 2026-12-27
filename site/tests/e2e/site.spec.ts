import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PAGES = ['/', '/demo', '/manifesto', '/blog', '/blog/the-map-we-didnt-know-we-were-missing', '/privacy', '/terms', '/license', '/legal', '/accessibility', '/404']

for (const path of PAGES) {
  test(`${path} is complete, clean and fits the screen`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(path)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40,}/)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/jensen-ide\.com\/og\/.+\.png$/)
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: page.viewportSize()!.height })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: `sideways scroll at ${width}` }).toBeLessThanOrEqual(0)
    }
    expect(await page.context().cookies()).toEqual([])
    expect(errors).toEqual([])
  })
}

test('reduced motion shows the content without accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of PAGES) {
    await page.goto(path)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations.map((violation) => `${path} ${violation.id} ${violation.nodes[0]?.target}`)).toEqual([])
  }
})
