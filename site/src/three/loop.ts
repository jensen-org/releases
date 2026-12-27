import { gsap } from 'gsap'
import { ref, watch } from 'vue'
import type { Engine } from './engine'

export interface Drawable {
  seen: boolean
  drawn: boolean
  readonly still: boolean
  readonly off: boolean
  active(): boolean
  draw(engine: Engine, t: number, dt: number, quality: number): void
  fail(error: unknown): void
}

export const motionPaused = ref(false)

export class NoWebGL extends Error {}

export function describeFailure(error: unknown): string {
  if (error instanceof NoWebGL) return '3D needs WebGL, which this browser has not provided.'
  const reason = error instanceof Error ? error.message : String(error)
  return `3D could not start: ${reason.split('\n')[0]}`
}

let loading: Promise<Engine> | null = null

let users = 0

export function acquireEngine(): Promise<Engine> {
  users++
  return (loading ??= import('./engine')
    .then(({ createEngine }) => createEngine())
    .catch((error: unknown) => {
      loading = null
      throw error
    }))
}

export function releaseEngine() {
  users--
  const current = loading
  current?.then((engine) => {
    if (users || loading !== current) return
    loading = null
    engine.dispose()
  }, () => {})
}

const pieces = new Set<Drawable>()
let current: Engine | null = null
let running = false
let T = 0
let slow = 0
let count = 0
let quality = 1
let lastY = 0

function tick(_time: number, delta: number) {
  const dt = Math.min(0.05, delta / 1000)
  if (!motionPaused.value) T += dt
  const y = window.scrollY
  if (delta < 200) {
    slow += (delta - slow) * 0.05
    if (++count > 60 && slow > 23 && quality > 0.7 && Math.abs(y - lastY) < 1) { quality = Math.max(0.7, quality * 0.85); count = 0 }
  }
  lastY = y
  let wanted = false
  for (const p of pieces) {
    if (!p.drawn || (p.seen && !p.off && (!p.still || p.active()))) {
      try {
        p.draw(current!, T + 2, p.still ? 10 : dt, quality)
      } catch (error) {
        pieces.delete(p)
        p.fail(error)
        continue
      }
    }
    wanted ||= p.seen && (!p.still || p.active())
  }
  if (document.hidden || !wanted) sleep()
}

function sleep() {
  if (!running) return
  running = false
  gsap.ticker.remove(tick)
}

export function wake() {
  if (running || !pieces.size || document.hidden) return
  running = true
  gsap.ticker.add(tick)
}

function onVisibility() {
  if (document.hidden) sleep()
  else wake()
}

const WAKERS = { passive: true, capture: true }

watch(motionPaused, wake)

export function addPiece(engine: Engine, piece: Drawable) {
  if (!pieces.size) {
    window.addEventListener('scroll', wake, WAKERS)
    window.addEventListener('resize', wake, WAKERS)
    document.addEventListener('visibilitychange', onVisibility)
  }
  current = engine
  pieces.add(piece)
  wake()
}

export function removePiece(piece: Drawable) {
  pieces.delete(piece)
  if (pieces.size) return
  sleep()
  current = null
  window.removeEventListener('scroll', wake, WAKERS)
  window.removeEventListener('resize', wake, WAKERS)
  document.removeEventListener('visibilitychange', onVisibility)
}
