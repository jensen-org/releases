import { expect, test, type Page } from '@playwright/test'

const SECTIONS = ['.op', '.say', '.line', '.agents', '#download', '.posts']

const y = (page: Page) => page.evaluate(() => Math.round(scrollY))
const end = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
const top = (page: Page, selector: string) => page.locator(selector).evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY - 60))
const jump = (page: Page, to: number) => page.evaluate((v) => scrollTo(0, v), to)
const statement = (page: Page) => page.locator('.tally').getAttribute('data-at')
const tab = async (page: Page) => (await page.locator('.line-stop[data-on="1"]').count()) - 1

async function burst(page: Page, deltaX: number, deltaY: number, events = 35) {
  for (let i = 0; i < events; i++) {
    const decay = Math.pow(0.92, i)
    await page.mouse.wheel(deltaX * decay, deltaY * decay)
    await page.waitForTimeout(16)
  }
}

async function settled(page: Page) {
  await page.waitForTimeout(400)
  let last = -1
  await expect.poll(async () => {
    const now = await y(page)
    const still = now === last
    last = now
    return still
  }, { intervals: [400], timeout: 15_000 }).toBe(true)
  return last
}

async function open(page: Page) {
  await page.goto('/')
  await page.locator('.op-app .ji').waitFor({ state: 'attached' })
  await page.waitForTimeout(1500)
  await page.mouse.move(600, 400)
}

async function stream(page: Page, delta: number, until: () => Promise<boolean>) {
  const seen: number[] = [await y(page)]
  const started = Date.now()
  let changedAt = Date.now()
  let longest = 0
  let where = 0
  while (!(await until())) {
    expect(Date.now() - started, `stuck, visited ${seen.join(' ')}`).toBeLessThan(90_000)
    await page.mouse.wheel(0, delta)
    await page.waitForTimeout(16)
    const now = await y(page)
    if (Math.abs(now - seen.at(-1)!) > 1) {
      if (Date.now() - changedAt > longest) {
        longest = Date.now() - changedAt
        where = seen.at(-1)!
      }
      changedAt = Date.now()
      seen.push(now)
    }
  }
  return { seen, longest, where }
}

test.use({ launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] } })

test.describe('landing wheel', () => {
  test.skip(({ isMobile }) => isMobile, 'pointer devices only')
  test.describe.configure({ timeout: 90_000 })
  test.beforeEach(async ({ page }) => open(page))

  test('a continuous stream walks to the end and back without stalling', async ({ page }) => {
    test.setTimeout(200_000)
    const bottom = await end(page)
    await page.mouse.wheel(0, 100)
    await expect(page.locator('.op-gate')).toBeVisible({ timeout: 20_000 })
    const down = await stream(page, 100, async () => (await y(page)) >= bottom - 4)
    expect(down.longest, `slowest step at ${down.where}`).toBeLessThan(3500)
    await settled(page)
    const up = await stream(page, -100, async () => (await y(page)) <= 4)
    expect(up.longest, `slowest step at ${up.where}`).toBeLessThan(1800)
  })

  test('tiny deltas move the page', async ({ page }) => {
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, 2)
      await page.waitForTimeout(16)
    }
    expect(await settled(page)).toBeGreaterThan(100)
  })

  test('more scrolling does not speed up the opening', async ({ page }) => {
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(1600)
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 100)
      await page.waitForTimeout(150)
    }
    await page.waitForTimeout(1500)
    await expect(page.locator('.op-gate')).toBeHidden()
  })

  test('a hold bar fills with the wheel, drains, then lets go', async ({ page }) => {
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(9000)
    const gate = await settled(page)
    const filled = () => page.locator('.op-gate [data-bar]').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
    for (let i = 0; i < 2; i++) await page.mouse.wheel(0, 100)
    await page.waitForTimeout(100)
    expect(await filled()).toBeGreaterThan(0.1)
    expect(await y(page)).toBe(gate)
    await page.waitForTimeout(1500)
    expect(await filled()).toBeLessThan(0.02)
    for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 100)
    await page.waitForTimeout(100)
    expect(await y(page), '800px is short of the 950px gate').toBe(gate)
    await page.waitForTimeout(1500)
    for (let i = 0; i < 13; i++) await page.mouse.wheel(0, 100)
    expect(await settled(page)).toBeGreaterThan(gate + 100)
  })

  test('the live app bar links to the demo', async ({ page }) => {
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(9000)
    await page.locator('.op-gate a', { hasText: 'Demo' }).click()
    await page.waitForURL('**/demo')
  })

  test('every gesture moves within 200ms', async ({ page }) => {
    await jump(page, await top(page, '.say'))
    await settled(page)
    for (let i = 0; i < 4; i++) {
      const before = await y(page)
      await page.mouse.wheel(0, 100)
      await page.waitForTimeout(200)
      expect(await y(page), `gesture ${i}`).not.toBe(before)
      await settled(page)
    }
  })

  test('a huge delta advances one sentence', async ({ page }) => {
    const say = await top(page, '.say')
    await jump(page, say)
    await settled(page)
    await page.mouse.wheel(0, 5000)
    await settled(page)
    await expect.poll(() => statement(page)).toBe('1')
  })

  test('one inertia burst advances one sentence, reversal goes back one', async ({ page }) => {
    await jump(page, await top(page, '.say'))
    await settled(page)
    await burst(page, 0, 300)
    await settled(page)
    await expect.poll(() => statement(page)).toBe('1')
    await burst(page, 0, -300)
    await settled(page)
    await expect.poll(() => statement(page)).toBe('0')
  })

  test('the timeline moves one tab per gesture, both ways and sideways', async ({ page }) => {
    const line = await top(page, '.line')
    await jump(page, line)
    await settled(page)
    const moves: [number, number, number][] = [[0, 400, 1], [0, 5000, 2], [400, 0, 3], [-400, 0, 2], [400, 60, 3], [-400, -60, 2], [0, 400, 3], [0, 400, 4], [0, 400, 5], [0, 400, 6], [0, -400, 5], [0, -400, 4]]
    for (const [dx, dy, expected] of moves) {
      await burst(page, dx, dy)
      await settled(page)
      await expect.poll(() => tab(page), { message: `after ${dx},${dy}` }).toBe(expected)
    }
  })

  test('reversing mid transition returns to the previous tab', async ({ page }) => {
    await jump(page, await top(page, '.line'))
    const start = await settled(page)
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(300)
    await page.mouse.wheel(0, -100)
    expect(Math.abs((await settled(page)) - start)).toBeLessThanOrEqual(4)
  })

  test('a scroll set mid transition never rests between stops', async ({ page }) => {
    const line = await top(page, '.line')
    await jump(page, line)
    await settled(page)
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(300)
    await jump(page, line + 40)
    const rested = await settled(page)
    expect(Math.abs(rested - line - 40)).toBeGreaterThan(4)
  })

  test('resizing mid transition lands on the same tab and keeps working', async ({ page }) => {
    await jump(page, await top(page, '.line'))
    await settled(page)
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(300)
    await page.setViewportSize({ width: 1100, height: 760 })
    await settled(page)
    await expect.poll(() => tab(page)).toBe(1)
    await page.mouse.wheel(0, 100)
    await settled(page)
    await expect.poll(() => tab(page)).toBe(2)
  })

  test('a route change mid transition leaves scrolling alive', async ({ page }) => {
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(300)
    await page.locator('header a[href="/manifesto"]').first().click()
    await page.waitForURL('**/manifesto')
    await page.waitForTimeout(2000)
    const before = await y(page)
    await page.mouse.wheel(0, 100)
    expect(await settled(page)).toBeGreaterThan(before)
  })
})

test.describe('demo and manifesto wheel', () => {
  test.skip(({ isMobile }) => isMobile, 'pointer devices only')
  test.describe.configure({ timeout: 90_000 })

  test('demo fills the bar before it advances one screen', async ({ page }) => {
    await page.goto('/demo')
    await page.locator('.deck-hold [data-bar]').first().waitFor({ state: 'attached' })
    await page.waitForTimeout(2000)
    await page.mouse.move(600, 400)
    const start = await settled(page)
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 100)
    await page.waitForTimeout(100)
    expect(await y(page)).toBe(start)
    await page.waitForTimeout(1500)
    for (let i = 0; i < 9; i++) await page.mouse.wheel(0, 100)
    const view = await page.evaluate(() => innerHeight - 60)
    expect(Math.abs((await settled(page)) - start - 0.6 * view)).toBeLessThanOrEqual(4)
  })

  test('the manifesto keeps the footer on screen', async ({ page }) => {
    await page.goto('/manifesto')
    await expect(page.locator('.man.is-moving')).toBeAttached()
    await expect(page.locator('footer.foot')).toBeInViewport()
    await jump(page, await top(page, '.man-acts'))
    await expect(page.locator('footer.foot')).toBeInViewport()
  })

  test('the demo keeps the footer on screen', async ({ page }) => {
    await page.goto('/demo')
    await expect(page.locator('.deck')).toBeAttached()
    await expect(page.locator('footer.foot')).toBeInViewport()
  })

  test('one inertia burst moves one manifesto statement, a huge delta too', async ({ page }) => {
    await page.goto('/manifesto')
    await page.waitForTimeout(2000)
    await page.mouse.move(600, 400)
    const acts = await top(page, '.man-acts')
    const view = await page.evaluate(() => innerHeight - 60)
    await jump(page, acts)
    await settled(page)
    await burst(page, 0, 300)
    expect(Math.abs((await settled(page)) - acts - 0.75 * view)).toBeLessThanOrEqual(4)
    await page.mouse.wheel(0, 5000)
    expect(Math.abs((await settled(page)) - acts - 1.5 * view)).toBeLessThanOrEqual(4)
  })
})

test('a 5000 delta from outside stops at the first resting place', async ({ page, isMobile }) => {
  test.skip(isMobile, 'pointer devices only')
  await open(page)
  const line = await top(page, '.line')
  await jump(page, line)
  await settled(page)
  await burst(page, 0, -400)
  await settled(page)
  await page.mouse.wheel(0, 5000)
  expect(Math.abs((await settled(page)) - line)).toBeLessThanOrEqual(4)
})

test('sections come in order and each fills at least one screen', async ({ page }) => {
  await open(page)
  const view = await page.evaluate(() => innerHeight - 60)
  const boxes = await page.evaluate((selectors) => selectors.map((s) => {
    const box = document.querySelector(s)!.getBoundingClientRect()
    return { top: box.top + scrollY, height: box.height }
  }), SECTIONS)
  for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.top, SECTIONS[i]).toBeGreaterThan(boxes[i - 1]!.top)
  for (const [i, box] of boxes.slice(0, -1).entries()) expect(box.height, SECTIONS[i]).toBeGreaterThanOrEqual(view - 1)
  const size = page.viewportSize()!
  if (size.width >= 700 && size.height >= 700) expect(Math.abs(boxes[4]!.height - view), 'download').toBeLessThanOrEqual(1)
  await page.goto('/#download')
  await expect.poll(async () => Math.abs((await page.locator('#download').evaluate((el) => el.getBoundingClientRect().top)) - 60)).toBeLessThanOrEqual(4)
})

test('keyboard keys and focus are never held back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard only')
  await open(page)
  const rest = async (key: string) => {
    await page.keyboard.press(key)
    return settled(page)
  }
  expect(await rest('PageDown')).toBeGreaterThan(400)
  expect(await rest('End')).toBeGreaterThanOrEqual((await end(page)) - 4)
  expect(await rest('Home')).toBeLessThanOrEqual(4)
  expect(await rest('Space')).toBeGreaterThan(400)
  expect(await rest('Shift+Space')).toBeLessThan(await end(page) / 2)
  await page.locator('#download a, #download button').first().focus()
  await settled(page)
  await expect(page.locator('#download a, #download button').first()).toBeInViewport()
})

test('the first screen is readable without scripts', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await context.newPage()
  await page.goto('/')
  test.skip((await page.locator('h1').count()) === 0, 'needs the prerendered build')
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.op-actions a').first()).toBeVisible()
  await context.close()
})

test('reduced motion never scrolls by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.posts').waitFor()
  await page.waitForTimeout(1500)
  await jump(page, 900)
  await page.waitForTimeout(1500)
  expect(await y(page)).toBe(900)
})
