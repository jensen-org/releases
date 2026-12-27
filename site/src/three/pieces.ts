import { gsap } from 'gsap'
import type { ReliefHandle } from '../types'
import type { Engine } from './engine'
import { motionPaused, type Drawable } from './loop'

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x)

export interface PieceOptions {
  kind: number
  size: number
  cx: number
  cy: number
  paper: boolean
}

export interface GlassHandle {
  cx: number
  cy: number
  k: number
  yaw: number
  calm: number
  flow: number
  kick: number
  off: boolean
  hidden: boolean
  to(kind: number): void
}

export abstract class Piece implements Drawable {
  seen = true
  drawn = false
  reduced = false
  canvas: HTMLCanvasElement | null = null
  out: CanvasRenderingContext2D | null = null
  onFail: (error: unknown) => void = () => {}
  cx: number
  cy: number
  k = 1
  yaw = 0
  calm = 1
  flow = 0
  kick = 0
  off = false
  hidden = false
  size: number
  paper: boolean
  private last = ''

  constructor(o: PieceOptions) {
    this.cx = o.cx
    this.cy = o.cy
    this.size = o.size
    this.paper = o.paper
  }

  get still() {
    return this.reduced || motionPaused.value
  }

  abstract prepare(engine: Engine): Promise<unknown>
  abstract moving(): boolean
  abstract to(kind: number): void
  abstract move(e: PointerEvent): void
  abstract leave(): void
  abstract click(e: MouseEvent): void
  protected abstract paint(engine: Engine, w: number, h: number, t: number, dt: number, quality: number): boolean

  protected signature(): unknown[] {
    return [this.cx, this.cy, this.k, this.yaw, this.calm, this.flow, this.off, this.hidden, this.canvas?.clientWidth, this.canvas?.clientHeight]
  }

  active(): boolean {
    return this.moving() || this.signature().join() !== this.last
  }

  redraw() {
    this.drawn = false
  }

  fail(error: unknown) {
    this.onFail(error)
  }

  protected resize(W: number, H: number) {
    const c = this.canvas!
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  }

  draw(engine: Engine, t: number, dt: number, quality: number) {
    const c = this.canvas
    if (!c?.clientWidth || !c.clientHeight) return
    if (!this.paint(engine, c.clientWidth, c.clientHeight, t, dt, quality)) return
    this.drawn = true
    this.last = this.signature().join()
  }
}

export class Relief extends Piece implements ReliefHandle {
  ridge: number | null = null
  private kind: number
  private next: number
  private X = 0
  private readonly phase: number
  private m = [0, 0]
  private mt = [0, 0]
  private v = [0, 0]
  private q = 0
  private qt = 0
  private l = [0, 0]
  private wave: [number, number, number] | null = null
  private S = 1

  constructor(o: PieceOptions) {
    super(o)
    this.kind = this.next = o.kind
    this.phase = o.kind * 1.7
  }

  prepare(engine: Engine) {
    return engine.ready.relief()
  }

  to(kind: number) {
    if (kind === this.next) return
    if (this.X > 0.5) this.kind = this.next
    this.next = kind
    this.X = 0
  }

  moving() {
    return this.q > 0.01 || this.qt > 0 || this.wave !== null || this.next !== this.kind || Math.abs(this.kick) > 0.004
  }

  protected signature() {
    return [...super.signature(), this.ridge]
  }

  private at(e: MouseEvent): number[] {
    const c = this.canvas!, b = c.getBoundingClientRect(), k = c.clientWidth / (b.width || 1)
    return [((e.clientX - b.left) * k - c.clientWidth * this.cx) / this.S, ((e.clientY - b.top) * k - c.clientHeight * this.cy) / this.S]
  }

  move(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const p = this.at(e)
    if (this.q < 0.02) { this.m = p.slice(); this.v = [0, 0] }
    this.mt = p
    this.qt = 1
  }

  leave() {
    this.qt = 0
  }

  click(e: MouseEvent) {
    const [x, y] = this.at(e)
    this.wave = [x!, y!, performance.now()]
  }

  protected paint(engine: Engine, w: number, h: number, t: number, dt: number, quality: number) {
    const d = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2, Math.sqrt(4.2e6 / (w * h))) * quality
    const W = Math.round(w * d), H = Math.round(h * d)
    this.resize(W, H)
    const e1 = 1 - Math.exp(-dt * 6), e2 = 1 - Math.exp(-dt * 3.2), still = this.calm
    this.q += (this.qt - this.q) * e2
    for (let i = 0; i < 2; i++) {
      const n = this.m[i]! + (this.mt[i]! - this.m[i]!) * e1
      const sp = clamp((n - this.m[i]!) / Math.max(dt, 0.004), -2.2, 2.2)
      this.m[i] = n
      this.v[i]! += (sp - this.v[i]!) * (1 - Math.exp(-dt * 5))
      this.l[i]! += (clamp(this.mt[i]!, -1.6, 1.6) * this.qt - this.l[i]!) * e2
    }
    const ry = this.yaw + (this.l[0]! * 0.24 + Math.sin(t * 0.37) * 0.09) * still
    const rx = (-this.l[1]! * 0.2 + Math.cos(t * 0.29) * 0.07) * still
    if (this.next !== this.kind) {
      this.X = Math.min(1, this.X + dt / 1.35)
      if (this.X >= 1) { this.kind = this.next; this.X = 0 }
    }
    this.kick *= Math.exp(-dt * 2.4)
    let age = this.wave ? (performance.now() - this.wave[2]) / 1700 : -1
    if (age > 1) { this.wave = null; age = -1 }
    const flow = Math.min(1.15, this.flow + Math.sin(Math.PI * this.X) * 0.75 + Math.abs(this.kick))
    const S = (this.S = Math.min(w, h) * this.size * this.k * (1 - 0.15 * Math.min(1, flow)))
    const ring = this.wave ? [this.wave[0], this.wave[1], age * Math.max(1, Math.hypot(w, h) / S / 3.4)] : [0, 0, -1]
    if (ring[2]! > 1) ring[2] = -1
    const C = [w * this.cx, h * this.cy], paper = this.paper ? 1 : 0, kx = this.X * this.X * (3 - 2 * this.X)
    return engine.relief(
      this.out!, W, H,
      { V: [W, H], C, S, P: paper, E: 0, U: d, K: ring, N: null },
      this.hidden ? null : {
        A: this.kind, B: this.next, X: kx, T: t + this.phase, F: flow, Q: this.q * still, W: this.ridge ?? 1,
        M: [...this.m], D: [...this.v], K: ring, G: [Math.sin(ry), Math.cos(ry), Math.sin(rx), Math.cos(rx)],
        H: paper, Y: 0, L: [...this.l], N: null, C, S, V: [w, h], Z: d,
      },
    )
  }
}

export class Glass extends Piece implements GlassHandle {
  private kind: number
  private readonly phase: number
  private spin = 0
  private turns = 0
  private l = [0, 0]
  private lt = [0, 0]

  constructor(o: PieceOptions) {
    super(o)
    this.kind = o.kind
    this.phase = o.kind * 2.1
  }

  prepare(engine: Engine) {
    return engine.ready.glass(this.kind)
  }

  to(kind: number) {
    if (kind === this.kind) return
    this.kind = kind
    this.redraw()
  }

  moving() {
    return Math.abs(this.lt[0]! - this.l[0]!) > 0.002 || Math.abs(this.lt[1]! - this.l[1]!) > 0.002
      || Math.abs(this.turns * Math.PI * 2 - this.spin) > 0.002 || Math.abs(this.kick) > 0.004
  }

  move(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const b = this.canvas!.getBoundingClientRect()
    this.lt = [clamp((e.clientX - b.left) / (b.width || 1) * 2 - 1, -1, 1), clamp((e.clientY - b.top) / (b.height || 1) * 2 - 1, -1, 1)]
  }

  leave() {
    this.lt = [0, 0]
  }

  click() {
    this.turns++
  }

  protected paint(engine: Engine, w: number, h: number, t: number, dt: number, quality: number) {
    const d = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2, Math.sqrt(1.5e6 / (w * h))) * quality
    const W = Math.round(w * d), H = Math.round(h * d)
    this.resize(W, H)
    const e = 1 - Math.exp(-dt * 3)
    this.l[0]! += (this.lt[0]! - this.l[0]!) * e
    this.l[1]! += (this.lt[1]! - this.l[1]!) * e
    this.spin += (this.turns * Math.PI * 2 - this.spin) * (1 - Math.exp(-dt * 2.2))
    this.kick *= Math.exp(-dt * 2)
    const ry = -0.42 + Math.sin(t * 0.32 + this.phase) * 0.16 + this.l[0]! * 0.5 + this.kick * 0.9 + this.spin + this.yaw
    const rx = 0.2 + Math.cos(t * 0.27 + this.phase) * 0.07 - this.l[1]! * 0.35
    const S = Math.min(w, h) * this.size * this.k
    return engine.glass(this.out!, W, H, this.kind, {
      V: [w, h], C: [w * this.cx, h * this.cy], L: [...this.l], S, T: t + this.phase, P: this.paper ? 1 : 0, X: d,
      G: [Math.sin(ry), Math.cos(ry), Math.sin(rx), Math.cos(rx)],
    })
  }
}

const ease = gsap.parseEase('power3.inOut')

export class Agent extends Piece implements GlassHandle {
  private target: number
  private weights: number[]
  private from: number[]
  private progress = 1
  private turn = 0
  private turnFrom = 0
  private turnTo = 0
  private l = [0, 0]
  private lt = [0, 0]

  constructor(index: number) {
    super({ kind: index, size: 0.42, cx: 0.5, cy: 0.5, paper: false })
    this.target = index
    this.weights = Array.from({ length: 6 }, (_, i) => (i === index ? 1 : 0))
    this.from = this.weights
  }

  prepare(engine: Engine) {
    return engine.ready.agent()
  }

  to(index: number) {
    if (index === this.target) return
    this.target = index
    this.from = this.weights
    this.progress = 0
    this.turnFrom = this.turn
    this.turnTo = (Math.floor(this.turn / (Math.PI * 2) + 1e-6) + 1) * Math.PI * 2
  }

  moving() {
    return this.progress < 1 || Math.abs(this.lt[0]! - this.l[0]!) > 0.002 || Math.abs(this.lt[1]! - this.l[1]!) > 0.002
  }

  protected signature() {
    return [...super.signature(), this.target]
  }

  move(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const b = this.canvas!.getBoundingClientRect()
    this.lt = [clamp((e.clientX - b.left) / (b.width || 1) * 2 - 1, -1, 1), clamp((e.clientY - b.top) / (b.height || 1) * 2 - 1, -1, 1)]
  }

  leave() {
    this.lt = [0, 0]
  }

  click() {}

  protected paint(engine: Engine, w: number, h: number, t: number, dt: number, quality: number) {
    const d = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2, Math.sqrt(4.2e6 / (w * h))) * quality
    const W = Math.round(w * d), H = Math.round(h * d)
    this.resize(W, H)
    this.progress = Math.min(1, this.progress + dt / 1.4)
    const k = ease(this.progress)
    this.weights = this.from.map((f, i) => f + ((i === this.target ? 1 : 0) - f) * k)
    this.turn = this.turnFrom + (this.turnTo - this.turnFrom) * k
    const e = 1 - Math.exp(-dt * 3)
    this.l = [this.l[0]! + (this.lt[0]! - this.l[0]!) * e, this.l[1]! + (this.lt[1]! - this.l[1]!) * e]
    const time = this.reduced ? 0 : t
    const ry = -0.42 + Math.sin(time * 0.5) * 0.2 + this.l[0]! * 0.4 + this.turn + this.yaw
    const rx = 0.16 + Math.cos(time * 0.4) * 0.07 + this.l[1]! * 0.3
    return engine.agent(this.out!, W, H, {
      w, h, cx: w * this.cx, cy: h * this.cy, S: Math.min(w, h) * this.size * this.k, rx, ry,
      lean: [...this.l], weights: [...this.weights],
    })
  }
}
