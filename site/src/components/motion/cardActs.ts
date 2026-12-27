import { createTimeline, type Timeline } from 'animejs/timeline'
import { set, stagger } from 'animejs/utils'

type Act = (card: HTMLElement, timeline: Timeline) => void

const all = (root: ParentNode, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)]
const children = (el: Element) => [...el.children] as HTMLElement[]
const rise = (y: number, duration: number) => ({ opacity: [0, 1], translateY: [y, 0], duration, ease: 'out(3)' })
const slide = (x: number, duration: number) => ({ opacity: [0, 1], translateX: [x, 0], duration, ease: 'out(3)' })

function ruleAfter(timeline: Timeline, row: HTMLElement, at: number) {
  row.dataset.rule = 'off'
  timeline.call(() => (row.dataset.rule = 'on'), at)
}

function typed(timeline: Timeline, el: HTMLElement, at: number, perSecond: number) {
  const text = el.textContent ?? ''
  const head = document.createElement('span')
  const tail = document.createElement('span')
  head.className = 'typed'
  tail.className = 'untyped'
  tail.textContent = text
  el.replaceChildren(head, tail)
  const state = { n: 0 }
  const duration = (text.length / perSecond) * 1000
  timeline.add(state, {
    n: text.length,
    duration,
    ease: 'linear',
    onUpdate: () => {
      const n = Math.floor(state.n + 0.001)
      head.textContent = text.slice(0, n)
      tail.textContent = text.slice(n)
      head.classList.toggle('caret', n > 0 && n < text.length)
    },
  }, at)
  return duration
}

function counted(timeline: Timeline, el: HTMLElement, at: number, duration: number) {
  const text = el.textContent ?? ''
  const match = text.match(/[\d.]+/)
  if (!match || /m \d/.test(text)) return void timeline.add(el, { opacity: [0, 1], duration: 400 }, at)
  const digits = (match[0].split('.')[1] ?? '').length
  const state = { v: 0 }
  el.textContent = text.replace(match[0], (0).toFixed(digits))
  timeline.add(state, { v: Number(match[0]), duration, ease: 'out(2)', onUpdate: () => (el.textContent = text.replace(match[0], state.v.toFixed(digits))) }, at)
}

const ask: Act = (card, timeline) => {
  const c = children(card.querySelector('.bd')!)
  const d = typed(timeline, c[0]!, 300, 22) + 750
  timeline
    .add(all(c[1]!, '.pl'), { ...slide(-10, 350), delay: stagger(70) }, d)
    .add(children(c[2]!), { ...rise(16, 500), delay: stagger(120) }, d + 700)
  all(c[2]!, '.big').forEach((el, i) => counted(timeline, el, d + 800 + i * 120, 1200))
  children(c[3]!).forEach((row, i) => ruleAfter(timeline, row, d + 2150 + i * 240))
  timeline.add(children(c[3]!), { ...slide(-26, 550), delay: stagger(240) }, d + 1600).add(c[4]!, { opacity: [0, 1], duration: 500 }, d + 2800)
}

const kinds: Act = (card, timeline) => {
  children(card).forEach((row, i) => {
    const at = 200 + i * 750
    const mark = row.querySelector('svg')!
    timeline.add([row.children[0]!, row.children[2]!], { ...slide(-14, 500), delay: stagger(120) }, at)
    ruleAfter(timeline, row, at + (i === 2 ? 1000 : 900))
    if (i === 3) timeline.add(mark, { opacity: [0, 1], duration: 220, loop: 4, alternate: true, ease: 'linear' }, at + 100)
    else if (i === 2) timeline.add(mark, { clipPath: ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'], duration: 900, ease: 'steps(8)' }, at + 100)
    else timeline.add(mark, { opacity: [0, 1], duration: 500, ease: 'out(2)' }, at + 100)
  })
}

const plan: Act = (card, timeline) => {
  const body = card.querySelector<HTMLElement>('.bd')!
  const c = children(body)
  const ok = c[0]!.querySelector<HTMLElement>('.bt1')!
  const changes = c[0]!.querySelector<HTMLElement>('.bt2')!
  const say = c[0]!.firstElementChild!
  const status = c[1]!
  const skeleton = document.createElement('div')
  skeleton.className = 'skeleton'
  skeleton.setAttribute('aria-hidden', 'true')
  for (const width of [24, 78, 40, 92, 86, 34, 70, 64]) {
    const bar = document.createElement('i')
    bar.style.width = `${width}%`
    skeleton.appendChild(bar)
  }
  body.appendChild(skeleton)
  set(c[0]!, { opacity: 0.35 })
  timeline
    .add(children(skeleton), { opacity: [1, 0.35], duration: 450, loop: 3, alternate: true, ease: 'inOut(1)', delay: stagger(50) }, 0)
    .add(skeleton, { opacity: 0, duration: 250 }, 1900)
    .add(c.slice(1), { ...rise(12, 500), delay: stagger(220) }, 2000)
    .add(c[0]!, { opacity: 1, duration: 400 }, 3200)
    .add(ok, { scale: [1, 0.92], duration: 160, loop: 1, alternate: true, ease: 'out(2)' }, 5000)
    .call(() => {
      status.textContent = 'Approved'
      status.classList.add('ok')
      say.textContent = 'Approved by you'
      ok.textContent = 'Start building'
    }, 5200)
    .add(changes, { opacity: 0, duration: 250 }, 5200)
    .add(status, { scale: [1.12, 1], duration: 500, ease: 'out(3)' }, 5200)
}

const cost: Act = (card, timeline) => {
  all(card, '.big').forEach((el, i) => counted(timeline, el, 250 + i * 120, 1800))
  set(all(card, '.slice'), { transformOrigin: '0 50%' })
  timeline.add(all(card, '.slice'), { scaleX: [0, 1], duration: 800, delay: stagger(700), ease: 'inOut(2)' }, 800).add(all(card, 'tr'), { ...rise(8, 450), delay: stagger(160) }, 1800)
  all(card, 'tr').forEach((row, i) => ruleAfter(timeline, row, 2250 + i * 160))
}

const guard: Act = (card, timeline) => {
  let at = 300
  for (const line of all(card, '.tl')) {
    const text = line.textContent ?? ''
    if (!text) continue
    if (text.startsWith('$')) at += typed(timeline, line, at, 34) + 300
    else {
      timeline.add(line, { opacity: [0, 1], duration: 10 }, at)
      at += /blocked|refused/.test(text) ? 550 : 350
    }
  }
}

const ACTS: Record<string, Act> = { ask, kinds, plan, cost, guard }

export function createAct(card: HTMLElement) {
  const timeline = createTimeline({ autoplay: false, playbackRate: card.dataset.play === 'ask' ? 1 / 0.6 : 1 })
  ACTS[card.dataset.play!]!(card, timeline)
  timeline.seek(0.01)
  return timeline
}
