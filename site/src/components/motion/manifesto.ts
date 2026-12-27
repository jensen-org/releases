import { gsap } from 'gsap'
import { onBeforeUnmount, onMounted, type Ref, watch } from 'vue'
import { BREAKPOINT } from '@/lib/breakpoints'
import type { ReliefHandle } from '@/types'
import { motionPaused } from '@/three/loop'
import { createAct } from './cardActs'
import { clearStyles, docTop, entrances, HEADER, riseWords, useMotion, useMoving, useTick, viewHeight } from './motion'
import { addZone, step } from './scroll'

export function useManifesto(root: Ref<HTMLElement | null>, piece: () => ReliefHandle | undefined) {
  const moving = useMoving()
  const acts = new Map<HTMLElement, ReturnType<typeof createAct>>()
  const observers: IntersectionObserver[] = []
  const timers: gsap.core.Tween[] = []
  let holding = false

  const play = (card: HTMLElement) => void timers.push(gsap.delayedCall(0.3, () => void (motionPaused.value ? acts.get(card)?.complete() : acts.get(card)?.play())))
  watch(motionPaused, (paused) => paused && acts.forEach((act) => act.complete()))

  const dropActs = () => {
    observers.splice(0).forEach((o) => o.disconnect())
    timers.splice(0).forEach((t) => t.kill())
    acts.forEach((act) => act.pause())
    acts.clear()
  }

  onMounted(() => {
    watch(
      [moving, root],
      () => {
        dropActs()
        if (!moving.value || !root.value) return
        root.value.querySelectorAll<HTMLElement>('[data-play]').forEach((card) => {
          acts.set(card, createAct(card))
          const observer = new IntersectionObserver(
            (entries) => {
              if (holding || !entries[entries.length - 1]!.isIntersecting) return
              observer.disconnect()
              play(card)
            },
            { threshold: 0.45 },
          )
          observer.observe(card)
          observers.push(observer)
        })
      },
      { immediate: true, flush: 'post' },
    )
  })
  onBeforeUnmount(dropActs)

  useMotion(root, () => {
    const page = root.value!
    const acts_ = page.querySelector<HTMLElement>('.man-acts')!
    const list = [...page.querySelectorAll<HTMLElement>('.man-st')]
    const modes = list.map((l) => Number(l.dataset.mode))
    const chaos = list.map((l) => Number(l.dataset.chaos))
    const words = (l: Element) => [...l.querySelectorAll('.rise')]
    const bits = (l: Element) => [...l.querySelectorAll<HTMLElement>('[data-in], [data-play]')].filter((e) => !/^H[1-3]$/.test(e.tagName))
    holding = window.innerWidth >= BREAKPOINT.md
    let index = -1
    let pending: gsap.core.Tween | undefined
    let flow = 0

    entrances(page, holding ? (el) => acts_.contains(el) : undefined)
    if (holding) list.forEach((l) => riseWords(l.querySelector('h1, h2')!))

    const zone = {
      root: acts_,
      count: list.length,
      gap: 0.75,
      at: (i: number) => (holding ? Math.round(docTop(acts_) - HEADER + i * 0.75 * viewHeight()) : -1e6),
    }
    const added = addZone(zone)

    const fit = () => {
      if (!holding) return
      list.forEach((l) => {
        const card = l.querySelector<HTMLElement>('[data-play]')
        if (!card) return
        card.style.zoom = '1'
        const kids = [...l.children]
        const all = kids[kids.length - 1]!.getBoundingClientRect().bottom - kids[0]!.getBoundingClientRect().top
        const room = l.clientHeight - 56 - (all - card.offsetHeight)
        card.style.zoom = Math.max(0.5, Math.min(1, room / card.offsetHeight)).toFixed(3)
      })
    }
    void document.fonts.ready.then(fit)

    const turn = () => {
      const i = step(zone)
      if (i === index) return
      const was = index
      const up = i > was
      const d = up ? 1 : -1
      index = i
      list.forEach((l, n) => {
        if (n === i) return
        gsap.killTweensOf([l, ...words(l), ...bits(l)])
        if (n === was) gsap.to(l, { y: -44 * d, autoAlpha: 0, duration: 0.38, ease: 'power2.in' })
        else gsap.set(l, { autoAlpha: 0 })
      })
      const l = list[i]!
      const wait = was < 0 ? 0 : 0.3
      gsap.killTweensOf(l)
      gsap.set(l, { y: 0, autoAlpha: 1 })
      gsap.fromTo(words(l), { yPercent: 118 * d }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.045, delay: wait, overwrite: true })
      gsap.fromTo(bits(l), { y: 40 * d, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.95, ease: 'expo.out', stagger: 0.09, delay: wait + 0.12, overwrite: true })
      pending?.kill()
      pending = gsap.delayedCall(wait + 0.75, () => {
        const card = l.querySelector<HTMLElement>('[data-play]')
        if (card) play(card)
      })
    }

    if (holding) {
      fit()
      turn()
    }

    const stopTick = useTick((_now, dt) => {
      if (holding) turn()
      const handle = piece()
      if (!handle) return
      let n = holding ? Math.max(0, index) : -1
      if (!holding) list.forEach((l, i) => l.getBoundingClientRect().top < window.innerHeight * 0.62 && (n = i))
      if (n < 0) return void (handle.flow = 0)
      handle.to(modes[n]!)
      flow += (chaos[n]! - flow) * (1 - Math.exp(-dt * 2.6))
      handle.flow = flow
    })

    return () => {
      stopTick()
      added.remove()
      pending?.kill()
      list.forEach((l) => gsap.killTweensOf([l, ...words(l), ...bits(l)]))
      clearStyles(...list)
      list.forEach((l) => l.querySelector<HTMLElement>('[data-play]')?.style.removeProperty('zoom'))
      const handle = piece()
      if (handle) handle.flow = 0
    }
  })
  return moving
}
