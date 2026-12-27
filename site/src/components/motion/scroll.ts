import { useMediaQuery } from '@vueuse/core'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis, { type VirtualScrollData } from 'lenis'
import { WheelGestures, type WheelEventState } from 'wheel-gestures'
import 'lenis/dist/lenis.css'
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { MOVING } from './media'
import { docTop, HEADER, viewHeight } from './motion'

export interface ZoneOptions {
  root: HTMLElement
  count: number
  at: (i: number) => number
  sideways?: boolean
  flow?: boolean
  hurry?: (i: number) => boolean
  need?: (i: number) => number
}

interface Zone extends ZoneOptions {
  fill: number
  shown: number
  fed: number
}

interface Stop { y: number; zone: Zone; i: number }

const STEP = 6
const GLIDE = 1.1
const zones = new Set<Zone>()
const classifier = WheelGestures({ preventWheelAction: false, reverseSign: false })
let wheeled: WheelEventState | undefined
classifier.on('wheel', (state) => (wheeled = state))

let lenis: Lenis | undefined
let moving: { y: number; until: number } | undefined
let landedAt = 0
let wheeledAt = 0
let direction = 0
let sum = 0
let lastSize = 0
let spent = false
let touching = false
let seenY = 0
let stillSince = 0
let heading = 1
let restIndex = -1
let resized: { index: number; at: number } | undefined

const land = () => {
  moving = undefined
  landedAt = performance.now()
}

export function scrollToY(y: number, soft = false) {
  if (!lenis) return window.scrollTo({ top: y })
  if (soft) return go(y, 1.7)
  moving = undefined
  lenis.scrollTo(y, { immediate: true, force: true })
}

export const pauseScroll = () => {
  moving = undefined
  lenis?.stop()
}

export function resumeScroll() {
  if (!lenis) return
  lenis.start()
  lenis.resize()
  lenis.scrollTo(window.scrollY, { immediate: true, force: true })
}

export const flowZone = (root: HTMLElement) =>
  addZone({ root, count: 2, flow: true, at: (i) => Math.round(docTop(root) - HEADER + i * Math.max(0, root.offsetHeight - viewHeight())) })

export const step = (z: { count: number; gap: number; at: (i: number) => number }) =>
  gsap.utils.clamp(0, z.count - 1, Math.round((window.scrollY - z.at(0)) / (z.gap * viewHeight())))

const stops = (): Stop[] =>
  [...zones]
    .flatMap((zone) => Array.from({ length: zone.count }, (_, i) => ({ y: Math.min(zone.at(i), lenis?.limit ?? Infinity), zone, i })))
    .filter((s) => s.y >= 0)
    .sort((a, b) => a.y - b.y)

function around(y: number, list = stops()) {
  const next = list.find((s) => s.y > y + 4)
  const previous = list.findLast((s) => s.y < y - 4)
  const here = list.find((s) => Math.abs(s.y - y) <= 4)
  const free = !!next && !!previous && next.zone === previous.zone && !!next.zone.flow
  return { next, previous, here, free }
}

function go(y: number, duration = GLIDE) {
  if (!lenis) return
  heading = Math.sign(y - window.scrollY) || heading
  restIndex = stops().findIndex((s) => Math.abs(s.y - y) <= 4)
  moving = { y, until: performance.now() + duration * 1000 + 150 }
  lenis.scrollTo(y, { duration, easing: gsap.parseEase('power2.inOut'), onComplete: land })
}

function scrollsInside(target: EventTarget | null, dy: number) {
  for (let el = target as HTMLElement | null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true
  }
  return false
}

const sidewaysAt = (y: number) => [...zones].some((z) => z.sideways && y >= z.at(0) - 4 && y <= z.at(z.count - 1) + 4)

function wheel(data: VirtualScrollData) {
  const event = data.event as WheelEvent
  if (!lenis || lenis.isStopped || event.type !== 'wheel' || event.ctrlKey) return true
  classifier.feedWheel(event)
  const y = moving?.y ?? lenis.targetScroll
  const sideways = Math.abs(data.deltaX) > Math.abs(data.deltaY) && sidewaysAt(y)
  const delta = sideways ? data.deltaX : data.deltaY
  if (!delta) return true
  if (!sideways && scrollsInside(event.target, delta)) {
    spent = true
    return true
  }

  const now = performance.now()
  wheeledAt = now
  const rising = Math.abs(delta) >= lastSize
  lastSize = Math.abs(delta)
  const reversed = Math.sign(delta) !== direction && (!direction || Math.abs(delta) > 2 || !!wheeled?.isStart)
  if (reversed || wheeled?.isStart) {
    spent = false
    sum = 0
  }
  if (reversed) direction = Math.sign(delta)
  const refuse = () => {
    if (event.cancelable) event.preventDefault()
    return false
  }

  if (moving && !reversed) {
    spent = true
    return refuse()
  }
  const list = stops()
  const { next, previous, free } = around(y, list)
  const target = direction > 0 ? next : previous
  const current = list.findLast((s) => s.y <= y + 4)
  const resting = current && Math.abs(current.y - y) <= 4 ? current : undefined

  const need = direction > 0 ? resting?.zone.need?.(resting.i) : 0
  if (need && target && !moving) {
    const { zone, i } = resting!
    if (zone.hurry?.(i)) return refuse()
    if (spent && wheeled?.isMomentum && now - landedAt < 1200) return refuse()
    zone.fill = Math.min(1, zone.fill + Math.min(160, Math.abs(delta)) / need)
    zone.fed = now
    if (zone.fill === 1) {
      zone.fill = 0
      spent = true
      go(target.y)
    }
    return refuse()
  }

  if (spent) {
    const since = now - landedAt
    const carryOn = wheeled?.isMomentum ? since > 2500 && lastSize >= 24 : rising && since > 250 && lastSize >= 4
    if (!carryOn) return refuse()
    spent = false
  }

  const between = direction > 0 ? !!current : !!previous && y <= list.at(-1)!.y + 4

  if (target && between && !free) {
    sum += Math.abs(delta)
    if (sum < STEP) return refuse()
    spent = true
    sum = 0
    if (direction > 0 && resting?.zone.hurry?.(resting.i)) return refuse()
    go(target.y)
    return refuse()
  }

  moving = undefined
  const room = target ? Math.abs(target.y - y) : Infinity
  if (Math.abs(delta) >= room) spent = true
  heading = direction
  data.deltaY = direction * Math.min(Math.abs(delta), room)
  data.deltaX = 0
  return true
}

function rest(now: number) {
  const y = window.scrollY
  if (moving && now > moving.until) land()
  if (Math.abs(y - seenY) > 0.5) {
    if (!moving) heading = Math.sign(y - seenY)
    seenY = y
    stillSince = now
  }
  if (resized) {
    if (now - resized.at < 400) return
    const stop = stops()[resized.index]
    resized = undefined
    if (stop) scrollToY(stop.y)
    return
  }
  if (!lenis || lenis.isStopped || touching || moving || now - stillSince < 200 || now - wheeledAt < 200) return
  const list = stops()
  const { next, previous, here, free } = around(y, list)
  restIndex = here ? list.findIndex((s) => Math.abs(s.y - y) <= 4) : -1
  if (here || free || !next || !previous) return
  const to = (heading > 0 ? next : previous).y
  const focused = document.activeElement
  if (focused && focused !== document.body) {
    const box = focused.getBoundingClientRect()
    const seen = box.bottom > HEADER && box.top < window.innerHeight
    if (seen && (box.top + y - to < HEADER || box.bottom + y - to > window.innerHeight)) return
  }
  go(to)
}

function onResize() {
  if (!lenis) return
  moving = undefined
  if (restIndex >= 0) resized = { index: restIndex, at: performance.now() }
}

function drain(now: number, dt: number) {
  zones.forEach((z) => {
    if (!z.need) return
    if (now - z.fed > 160) z.fill = Math.max(0, z.fill - dt / 0.8)
    if (z.shown === z.fill) return
    z.shown = z.fill > z.shown ? z.shown + (z.fill - z.shown) * Math.min(1, dt * 14) : z.fill
    if (Math.abs(z.fill - z.shown) < 0.002) z.shown = z.fill
    z.root.querySelectorAll<HTMLElement>('[data-bar]').forEach((bar) => (bar.style.transform = `scaleX(${z.shown.toFixed(4)})`))
  })
}

function frame(time: number, delta: number) {
  lenis?.raf(time * 1000)
  drain(performance.now(), Math.min(0.05, delta / 1000))
  document.documentElement.classList.toggle('x-held', sidewaysAt(window.scrollY))
  rest(performance.now())
}

export function addZone(options: ZoneOptions) {
  const zone: Zone = { ...options, fill: 0, shown: 0, fed: 0 }
  zones.add(zone)
  return {
    next: () => {
      zone.fill = 0
      const target = around(moving?.y ?? window.scrollY).next
      if (target) go(target.y)
    },
    remove: () => {
      zones.delete(zone)
      document.documentElement.classList.remove('x-held')
    },
  }
}

const touched = (event: TouchEvent) => {
  touching = event.touches.length > 0
  moving = undefined
}
const TOUCH = ['touchstart', 'touchend', 'touchcancel'] as const

function destroy() {
  if (!lenis) return
  gsap.ticker.remove(frame)
  window.removeEventListener('resize', onResize)
  TOUCH.forEach((name) => window.removeEventListener(name, touched))
  moving = undefined
  resized = undefined
  lenis.destroy()
  lenis = undefined
}

export function useSmoothScroll() {
  const moving = useMediaQuery(MOVING)
  onMounted(() =>
    watch(
      moving,
      (on) => {
        destroy()
        if (!on) return
        lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, allowNestedScroll: true, autoRaf: false, virtualScroll: wheel })
        lenis.on('scroll', ScrollTrigger.update)
        window.addEventListener('resize', onResize)
        TOUCH.forEach((name) => window.addEventListener(name, touched, { passive: true }))
        gsap.ticker.lagSmoothing(0)
        gsap.ticker.add(frame)
      },
      { immediate: true },
    ),
  )
  onBeforeUnmount(destroy)
}

import.meta.hot?.accept(() => import.meta.hot!.invalidate())
