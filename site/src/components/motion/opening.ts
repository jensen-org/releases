import { utils as anime } from 'animejs'
import { gsap } from 'gsap'
import type { Ref } from 'vue'
import { BREAKPOINT } from '@/lib/breakpoints'
import { appCommands } from '@/lib/appBus'
import type { ReliefHandle } from '@/types'
import { clearStyles, docTop, HEADER, mix, smooth, unit, useMotion, useTick, viewHeight } from './motion'
import { createRing } from './ringGraph'
import { motionPaused } from '@/three/loop'
import { addZone } from './scroll'

export interface OpeningRefs {
  root: Ref<HTMLElement | null>
  stage: Ref<HTMLElement | null>
  lead: Ref<HTMLElement | null>
  frame: Ref<HTMLElement | null>
  graph: Ref<HTMLCanvasElement | null>
  count: Ref<HTMLElement | null>
  app: Ref<HTMLElement | null>
  gate: Ref<HTMLElement | null>
  cue: Ref<HTMLElement | null>
  hero: () => ReliefHandle | undefined
}

let told: string | undefined
const tell = (command: string) => {
  told = command
  appCommands.emit({ channel: 'main', command })
}
const retell = () => void (told && tell(told))

export function useOpening(refs: OpeningRefs) {
  let skip = () => {}
  useMotion(refs.root, () => {
    const show = refs.root.value!
    const stage = refs.stage.value!
    const lead = refs.lead.value!
    const frame = refs.frame.value!
    const canvas = refs.graph.value!
    const count = refs.count.value!
    const app = refs.app.value!
    const gate = refs.gate.value!
    const cue = refs.cue.value!
    const piece = frame.querySelector<HTMLElement>('.op-piece')!
    const digits = [...count.querySelectorAll<HTMLElement>('[data-digit]')]
    const state = { fade: 0, lead: 0, open: 0, flip: 0, draw: 0, hot: 0, into: 0, done: 0 }
    let ring: ReturnType<typeof createRing> | undefined
    let home: gsap.core.Timeline | undefined
    let spots: { x: number; y: number; g: number } | undefined
    let spotAt = 0
    let told = false
    let shift = 0
    let gateShown = 0

    const finish = () => {
      if (told) return
      told = true
      tell('tour')
    }
    const intro = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' }, onComplete: finish })
    intro
      .to(state, { lead: 1, duration: 0.75, ease: 'power2.in' }, 0)
      .to(state, { open: 1, duration: 1.5, ease: 'expo.inOut' }, 0.05)
      .to(state, { flip: 1, duration: 1.7, ease: 'power3.inOut' }, 0.75)
      .to(state, { draw: 1, duration: 1.7, ease: 'power1.out' }, 1.75)
      .to(state, { hot: 1, duration: 1.6 }, 2.95)
      .to(state, { into: 1, duration: 1.6, ease: 'expo.inOut' }, 5.1)
      .to(state, { done: 1, duration: 0.5 }, 6.35)
    if (window.scrollY - docTop(show) + HEADER > viewHeight() * 0.6) {
      intro.progress(1)
      finish()
    }

    const zone = addZone({
      root: show,
      count: 3,
      at: (i) => Math.round(docTop(show) - HEADER + [0, viewHeight() * 0.9 + HEADER, show.offsetHeight][i]!),
      need: (i) => (i === 1 ? 950 : 0),
      hurry: (i) => {
        if (i !== 1 || state.done >= 1) return false
        intro.timeScale(4).play()
        return true
      },
    })
    skip = zone.next

    const find = (now: number) => {
      if (spots && now - spotAt < 120) return
      spotAt = now
      const graph = app.querySelector('[data-graph]')
      if (!graph) {
        spots = undefined
        return
      }
      const origin = stage.getBoundingClientRect()
      const box = graph.getBoundingClientRect()
      spots = box.width > 40 ? { x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2 - shift, g: Math.max(40, Math.min(box.width - 156, box.height - 74) / 2) } : undefined
    }

    const roll = (value: number) => {
      const v = Math.floor(value) + smooth(0.25, 0.75, value % 1)
      const ones = v % 10
      const tens = Math.floor(v / 10) + Math.max(0, ones - 9)
      anime.set(digits[0]!, { translateY: `${-tens}em` })
      anime.set(digits[1]!, { translateY: `${-ones}em` })
    }

    const paint = (now: number) => {
      const pos = window.scrollY - docTop(show) + HEADER
      const V = viewHeight()
      const w = stage.clientWidth
      const h = stage.clientHeight
      const small = w < BREAKPOINT.md
      const t = intro.time()
      const end = intro.duration()
      if (!home && pos > 8 && t < end) {
        if (motionPaused.value) intro.progress(1)
        else if (intro.paused()) intro.timeScale(0.85).play()
      }
      if (!home && pos < 2 && t >= end) {
        home = gsap.timeline({
          onComplete: () => {
            home = undefined
            state.fade = 0
            intro.pause(0)
          },
        })
        home
          .to(state, { fade: 1, duration: 0.6, ease: 'power2.inOut' })
          .add(() => {
            state.flip = state.draw = state.hot = state.into = state.done = 0
            state.fade = 0
            told = false
            tell('home')
          })
          .to(state, { open: 0, duration: 1.3, ease: 'expo.inOut' })
          .to(state, { lead: 0, duration: 0.9, ease: 'power3.out' }, '-=0.55')
      }
      const shut = !!home && state.into < 1
      if (pos > V * 1.3 && t < end && !home) intro.timeScale(2.4)
      const out = unit((pos - V * 0.9 - HEADER - 4) / V)
      const e = state.open
      const pad = parseFloat(getComputedStyle(lead).paddingLeft)
      const f0 = small ? { t: lead.offsetHeight + 8, s: 20, b: 20 } : { t: lead.offsetHeight + 6, s: pad, b: 26 }
      const ox = smooth(0, 0.35, out)
      const gap = small ? 6 : 10
      const cut = ox * gap * 0.42
      const foot = ox * (44 - gap * 0.58)
      const side = (mix(f0.s, 0, e) + cut).toFixed(1)
      frame.style.clipPath = `inset(${(mix(f0.t, 0, e) + cut).toFixed(1)}px ${side}px ${(mix(f0.b, 0, e) + foot).toFixed(1)}px ${side}px round ${(mix(24, 0, e) + ox * (23 + gap - gap * 0.42)).toFixed(1)}px)`
      lead.style.opacity = String(1 - state.lead)
      lead.style.transform = `translate3d(0,${(-state.lead * 60).toFixed(1)}px,0)`
      lead.style.visibility = state.lead >= 1 ? 'hidden' : 'visible'
      cue.style.opacity = String(1 - unit(e * 3))

      const fh = h - f0.t - f0.b
      const fw = w - f0.s * 2
      const s0 = Math.min(fw, fh) * 0.405
      const c1: [number, number] = small ? [w / 2, h * 0.61] : [w * 0.655, h * 0.5]
      const g1 = small ? Math.min(w * 0.31, h * 0.25) : Math.min(h * 0.36, w * 0.24)
      const m = smooth(0.1, 0.9, state.flip)
      const x = mix(w / 2, c1[0], m)
      const y = mix(mix(f0.t + fh / 2, h / 2, e), c1[1], m)
      const size = mix(mix(s0, g1 * 1.08, e), g1 * 1.04, m)
      const angle = state.flip * 180
      const hero = refs.hero()
      if (hero) {
        hero.cx = x / w
        hero.cy = y / h
        hero.k = size / (Math.min(w, h) * 0.42)
        hero.yaw = (Math.min(angle, 90) * Math.PI) / 180
        hero.calm = 1 - smooth(0, 0.35, state.flip)
        hero.flow = 0.5 * (shut ? Math.sin(Math.PI * state.open) : Math.sin(Math.PI * unit(t / 1.5))) * (state.flip < 0.02 ? 1 : Math.max(0, 1 - state.flip * 2))
        hero.off = angle >= 90
      }
      piece.style.visibility = angle >= 90 ? 'hidden' : ''

      const on = angle > 90 && state.done < 1
      canvas.style.visibility = on ? 'visible' : 'hidden'
      if (on) {
        ring ??= createRing(canvas)
        if (state.into > 0) find(now)
        const into = state.into
        const spot = spots ?? { x: w / 2, y: h / 2, g: g1 * 0.8 }
        const gx = mix(x, spot.x, into)
        const gy = mix(y, spot.y, into)
        ring.draw({ cx: gx, cy: gy, g: mix(g1, spot.g, into), draw: Math.max(0.02, state.draw), hot: state.hot, keep: 1 - smooth(0, 0.5, into), light: smooth(0.45, 0.8, into) })
        canvas.style.transformOrigin = `${gx}px ${gy}px`
        canvas.style.transform = angle < 180 ? `perspective(1600px) rotateY(${(angle - 180).toFixed(2)}deg)` : 'none'
        canvas.style.opacity = String((1 - state.done) * (spots ? 1 : 1 - smooth(0, 0.3, into)))
        roll(ring.total * state.hot)
      }

      const c = smooth(0.02, 0.3, state.hot) * (1 - smooth(0.05, 0.35, state.into))
      count.style.opacity = String(c)
      count.style.visibility = c > 0 ? 'visible' : 'hidden'
      count.style.transform = `translate3d(0,${(24 * (1 - smooth(0, 0.35, state.hot))).toFixed(1)}px,0)`

      const ap = smooth(0.3, 0.85, state.into)
      app.style.opacity = String(ap * (1 - state.fade))
      shift = ap < 1 ? 70 * (1 - state.into) : 0
      const own = app.querySelector<HTMLElement>('[data-graph]')
      if (own) own.style.opacity = state.done < 1 ? String(state.done) : ''
      app.style.visibility = ap > 0 ? 'visible' : 'hidden'
      app.style.transform = ap < 1 ? `translate3d(0,${(70 * (1 - state.into)).toFixed(1)}px,0)` : 'none'
      app.style.pointerEvents = state.done >= 1 ? 'auto' : 'none'
      const goal = state.done * (1 - state.fade) * (1 - smooth(0, 0.12, out))
      gateShown += (goal - gateShown) * 0.16
      if (gateShown < 0.004) gateShown = 0
      gate.style.opacity = gateShown.toFixed(3)
      gate.style.visibility = gateShown ? 'visible' : 'hidden'
    }

    const stopTick = useTick((now) => {
      if (window.scrollY < docTop(show) + show.offsetHeight + 40) paint(now)
    })

    return () => {
      stopTick()
      home?.kill()
      zone.remove()
      clearStyles(lead, frame, piece, canvas, count, app, gate, cue, ...digits, app.querySelector('[data-graph]'))
      const hero = refs.hero()
      if (hero) Object.assign(hero, { cx: 0.5, cy: 0.5, k: 1, yaw: 0, calm: 1, flow: 0, off: false })
    }
  })
  return { skip: () => skip(), retell }
}
