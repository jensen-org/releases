import { layout } from './layout'
import { token } from './token'
import type { GraphLayout, Reach, Repo } from './types'

export interface RingOptions { repo: Repo; onHover: (id: number | null) => void }

const TAU = 7

function curve(x: CanvasRenderingContext2D, p: number[]) {
  x.beginPath()
  x.moveTo(p[0]!, p[1]!)
  x.bezierCurveTo(p[2]!, p[3]!, p[4]!, p[5]!, p[6]!, p[7]!)
  x.stroke()
}

function dot(x: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  x.beginPath()
  x.arc(cx, cy, r, 0, TAU)
}

export class Ring {
  repo: Repo
  live: Record<number, { until: number; note: string }> = {}
  hover: number | null = null
  private sel: number | null = null
  private reach: Reach | null = null
  private selAt = 0
  private view = { x: 0, y: 0, k: 1 }
  private visible = true
  private dead = false
  private raf = 0
  private w = 0
  private h = 0
  private d = 1
  private g = { x: 0, y: 0, r: 1 }
  private size2 = 0
  private graph: GraphLayout | null = null
  private sheet: HTMLCanvasElement | null = null
  private still = window.matchMedia('(prefers-reduced-motion: reduce)')
  private resizes = new ResizeObserver(() => this.resize())
  private sight = new IntersectionObserver((entries) => {
    this.visible = entries[entries.length - 1]!.isIntersecting
    this.kick()
  })
  private paint: { ink: string; muted: string; hot: string; warm: string; font: string }
  private onMotion = () => this.kick()

  constructor(private canvas: HTMLCanvasElement, private options: RingOptions) {
    this.repo = options.repo
    this.paint = { ink: token('--ink'), muted: token('--muted'), hot: token('--blue'), warm: token('--panel'), font: token('--font-code') }
    this.still.addEventListener('change', this.onMotion)
    this.resizes.observe(canvas)
    this.sight.observe(canvas)
    this.resize()
    void document.fonts?.ready.then(() => this.kick())
  }

  destroy() {
    this.dead = true
    cancelAnimationFrame(this.raf)
    this.resizes.disconnect()
    this.sight.disconnect()
    this.still.removeEventListener('change', this.onMotion)
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    this.d = Math.min(window.devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(w * this.d)
    this.canvas.height = Math.round(h * this.d)
    this.w = w
    this.h = h
    this.rebuild()
  }

  private geometry() {
    const r = Math.max(40, Math.min(this.w - 156, this.h - 74) / 2)
    return { x: this.w / 2 + this.view.x, y: this.h / 2 + this.view.y, r: r * this.view.k }
  }

  setView(x: number, y: number, k: number) {
    const zoomed = k !== this.view.k
    this.view = { x, y, k }
    if (zoomed) return this.rebuild()
    this.g = this.geometry()
    this.kick()
  }

  rebuild() {
    if (!this.w) return
    this.g = this.geometry()
    this.graph = layout(this.repo, this.g.r)
    this.paintStatic()
    this.kick()
  }

  private radius(i: number) {
    return Math.min(5.2, 1.9 + Math.sqrt(this.graph!.degree[i] ?? 0) * 0.75) * Math.min(1.25, Math.max(0.8, this.g.r / 300))
  }

  private paintStatic() {
    const graph = this.graph!
    const S = Math.ceil((this.g.r + 26) * 2)
    const d = S * this.d > 4096 ? 4096 / S : this.d
    const sheet = (this.sheet = document.createElement('canvas'))
    sheet.width = sheet.height = Math.max(2, Math.round(S * d))
    this.size2 = S
    const x = sheet.getContext('2d')!
    x.scale(d, d)
    x.translate(S / 2, S / 2)
    x.lineCap = 'round'
    x.lineWidth = 1
    x.globalAlpha = 0.3
    for (const e of graph.edges) {
      x.strokeStyle = e.c
      curve(x, e.p)
    }
    for (const a of graph.arcs) {
      const R = this.g.r + 9
      x.strokeStyle = a.c
      x.lineWidth = 1.4
      x.globalAlpha = 0.75
      x.beginPath()
      x.arc(0, 0, R, a.from, a.to)
      x.stroke()
      x.globalAlpha = 0.45
      x.lineWidth = 1
      for (let t = a.from; t <= a.to; t += 0.09) {
        x.beginPath()
        x.moveTo(Math.cos(t) * (R + 3), Math.sin(t) * (R + 3))
        x.lineTo(Math.cos(t) * (R + 9), Math.sin(t) * (R + 9))
        x.stroke()
      }
    }
    x.globalAlpha = 1
    graph.pos.forEach((p, id) => {
      x.fillStyle = p.c
      dot(x, p.x, p.y, this.radius(id))
      x.fill()
    })
  }

  select(id: number | null, reach: Reach | null) {
    this.sel = id
    this.reach = reach
    this.selAt = performance.now()
    this.kick()
  }

  touch(id: number, note: string, ms: number) {
    this.live[id] = { until: performance.now() + ms, note }
    this.kick()
  }

  private kick() {
    if (this.dead || this.raf) return
    this.raf = requestAnimationFrame((t) => {
      this.raf = 0
      this.draw(t)
    })
  }

  private draw(now: number) {
    const graph = this.graph
    if (this.dead || !this.sheet || !graph || !this.visible) return
    const x = this.canvas.getContext('2d')!
    const { d, g, paint } = this
    const still = this.still.matches
    x.setTransform(d, 0, 0, d, 0, 0)
    x.clearRect(0, 0, this.w, this.h)
    x.save()
    x.translate(g.x, g.y)
    x.globalAlpha = this.reach?.ids.length ? 0.32 : 1
    x.drawImage(this.sheet, -this.size2 / 2, -this.size2 / 2, this.size2, this.size2)
    x.globalAlpha = 1

    if (this.reach) {
      const { hops, ids } = this.reach
      const grow = still ? 99 : (now - this.selAt) / 170
      x.strokeStyle = paint.hot
      for (const e of graph.edges) {
        const from = hops[e.s]
        const to = hops[e.t]
        if (from === undefined || to === undefined || from === to) continue
        const far = Math.max(from, to)
        const a = Math.min(1, grow - far + 1)
        if (a <= 0) continue
        x.globalAlpha = (0.8 * a) / Math.sqrt(far)
        x.lineWidth = far === 1 ? 1.8 : 1.1
        curve(x, e.p)
      }
      x.globalAlpha = 1
      x.fillStyle = paint.hot
      for (const i of ids) {
        const p = graph.pos[i]
        if (!p || grow - hops[i]! < 0) continue
        dot(x, p.x, p.y, this.radius(i) + 1.2)
        x.fill()
      }
      const P = this.sel === null ? undefined : graph.pos[this.sel]
      if (P) {
        x.fillStyle = paint.warm
        dot(x, P.x, P.y, this.radius(this.sel!) + 2)
        x.fill()
        x.strokeStyle = paint.hot
        x.lineWidth = 2
        dot(x, P.x, P.y, this.radius(this.sel!) + 7)
        x.stroke()
      }
    }

    let liveNow = false
    const notes: { x: number; y: number; note: string }[] = []
    for (const [key, l] of Object.entries(this.live)) {
      const p = graph.pos[Number(key)]
      if (now > l.until || !p) {
        delete this.live[Number(key)]
        continue
      }
      liveNow = true
      const beat = still ? 0.5 : (now / 700) % 1
      x.strokeStyle = paint.hot
      x.lineWidth = 2
      x.globalAlpha = 1 - beat
      dot(x, p.x, p.y, 5 + beat * 16)
      x.stroke()
      x.globalAlpha = 1
      x.fillStyle = paint.warm
      dot(x, p.x, p.y, 5.5)
      x.fill()
      x.stroke()
      if (l.note) notes.push({ x: p.x, y: p.y, note: l.note })
    }
    const H = this.hover === null ? undefined : graph.pos[this.hover]
    if (H) {
      x.strokeStyle = paint.ink
      x.lineWidth = 1.5
      dot(x, H.x, H.y, this.radius(this.hover!) + 4)
      x.stroke()
    }
    x.restore()

    x.font = `600 10px ${paint.font}`
    x.textBaseline = 'middle'
    x.letterSpacing = '1.4px'
    for (const a of graph.arcs) {
      x.fillStyle = a.c
      const c = Math.cos(a.mid)
      const R = g.r + 25
      x.textAlign = Math.abs(c) < 0.25 ? 'center' : c > 0 ? 'left' : 'right'
      x.fillText(a.label, g.x + c * R, g.y + Math.sin(a.mid) * R)
    }
    x.letterSpacing = '0px'
    for (const n of notes) {
      x.font = `500 11px ${paint.font}`
      const w = x.measureText(n.note).width + 16
      const px = Math.max(w / 2 + 6, Math.min(this.w - w / 2 - 6, g.x + n.x * 0.86))
      const py = g.y + n.y * 0.86
      x.fillStyle = paint.hot
      x.fillRect(px - w / 2, py - 11, w, 22)
      x.fillStyle = paint.warm
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText(n.note, px, py + 0.5)
    }
    const busy = this.reach && now - this.selAt < 2500
    if (!still && (liveNow || busy)) this.kick()
    else if (liveNow) setTimeout(() => this.kick(), 300)
  }

  private at(event: MouseEvent) {
    const box = this.canvas.getBoundingClientRect()
    const scale = this.w / (box.width || 1)
    const mx = (event.clientX - box.left) * scale - this.g.x
    const my = (event.clientY - box.top) * scale - this.g.y
    let best: number | null = null
    let distance = 15
    this.graph?.pos.forEach((p, id) => {
      const q = Math.hypot(p.x - mx, p.y - my)
      if (q < distance) {
        distance = q
        best = id
      }
    })
    return best as number | null
  }

  pick(event: MouseEvent) {
    return this.at(event)
  }

  point(event: MouseEvent | null) {
    const hit = event && this.at(event)
    this.canvas.style.cursor = hit === null ? 'grab' : 'pointer'
    if (hit === this.hover) return
    this.hover = hit
    this.options.onHover(hit)
    this.kick()
  }
}
