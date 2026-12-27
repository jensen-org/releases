// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import LiveApp from '../../src/components/app/LiveApp.vue'
import { makeRepo, unit } from '../../src/demo'
import { appCommands } from '../../src/lib/appBus'

const context = new Proxy({} as Record<string, unknown>, {
  get: (target, key: string) => (key in target ? target[key] : () => ({ width: 0 })),
})

class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let app: VueWrapper

const click = async (label: string) => {
  const button = app.findAll('button').find((b) => b.text() === label)
  if (!button) throw new Error(`no button labelled ${label}`)
  await button.trigger('click')
}
const wait = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}

beforeAll(() => {
  for (const name of ['ink', 'muted', 'blue', 'panel', 'paper', 'cyan', 'red', 'green', 'code-dim', 'grey-77', 'font-code']) {
    document.documentElement.style.setProperty(`--${name}`, 'x')
  }
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', Observer)
  vi.stubGlobal('IntersectionObserver', Observer)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never)
  app = mount(LiveApp, { attachTo: document.body, global: { plugins: [PrimeVue] } })
})

afterAll(() => {
  app.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('live app', () => {
  it('traces the files that depend on money.ts', () => {
    const repo = makeRepo()
    expect(repo.reach(repo.byPath['packages/core/money.ts']!, 'impact').count).toBe(51)
    expect(unit(repo).pos.filter(Boolean)).toHaveLength(repo.files.filter((f) => !f.hidden).length)
  })

  it('writes a plan and waits for approval', async () => {
    await click('Start the agent')
    await wait(14200)
    expect(app.text()).toContain('Plan approval')
    expect(app.text()).toContain('0 / 4 DONE')
  })

  it('builds once approved', async () => {
    await click('Approve')
    await wait(1200 + 4 * 3400)
    expect(app.text()).toContain('4/4 steps')
    expect(app.findAll('circle.fresh-node')).toHaveLength(2)
    expect(app.findAll('circle.draft-node')).toHaveLength(6)
    expect(app.text()).toContain('Land')
  })

  it('refuses to commit a secret from the terminal', async () => {
    const input = app.find('input[aria-label="Terminal command"]')
    await input.setValue('git commit .env')
    await input.trigger('keydown', { key: 'Enter' })
    expect(app.text()).toContain('jensen: commit blocked')
  })

  it('lists the files that import a path', async () => {
    const input = app.find('input[aria-label="Terminal command"]')
    await input.setValue('jensen query . "dependents:packages/core/money.ts"')
    await input.trigger('keydown', { key: 'Enter' })
    expect(app.text()).not.toContain('no file at')
    expect(app.text()).not.toContain('no file imports it')
    await input.setValue('jensen query . "dependents:nope.ts"')
    await input.trigger('keydown', { key: 'Enter' })
    expect(app.text()).toContain('no file at nope.ts')
  })

  it('obeys only the commands sent on its channel', async () => {
    appCommands.emit({ channel: 'a', command: 'home' })
    await flushPromises()
    expect(app.text()).toContain('Land')
    appCommands.emit({ channel: 'main', command: 'home' })
    await flushPromises()
    expect(app.text()).toContain('Start the agent')
  })
})
