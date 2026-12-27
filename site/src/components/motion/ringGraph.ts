import { gsap } from 'gsap'
import { COLOR_TOKENS, DARK_COLOR_TOKENS, makeRepo, unit } from '@/demo'
import { mix, smooth } from './motion'

export interface RingView { cx: number; cy: number; g: number; draw: number; hot: number; keep: number; light: number }

const SAMPLES = 28

const MODULES = ['auth/token', 'money', 'cache', 'date', 'env', 'events', 'logger', 'retry']

export interface RingTarget { path: string; name: string; total: number }

export function pickTarget(): RingTarget {
  const repo = makeRepo()
  const path = `packages/core/${gsap.utils.random(MODULES)}.ts`
  return { path, name: path.slice('packages/core/'.length), total: repo.reach(repo.byPath[path]!, 'impact').count }
}

export function createRing(canvas: HTMLCanvasElement, path: string) {
  const repo = makeRepo()
  const graph = unit(repo)
  const target = repo.byPath[path]!
  const hops = repo.reach(target, 'impact').hops
  const edges = graph.edges.map((edge) => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = edge.p as [number, number, number, number, number, number, number, number]
    const points = new Float32Array(SAMPLES * 2)
    for (let i = 0; i < SAMPLES; i++) {
      const t = i / (SAMPLES - 1)
      const u = 1 - t
      points[i * 2] = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3
      points[i * 2 + 1] = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
    }
    const a = hops[edge.s]
    const b = hops[edge.t]
    return { points, key: graph.pos[edge.s]!.key, delay: ((Math.atan2(y0, x0) / (Math.PI * 2) + 1) % 1) * 0.55, hop: a != null && b != null && a !== b ? Math.max(a, b) : 0 }
  })
  const nodes = graph.pos.flatMap((p, i) =>
    p ? [{ x: p.x, y: p.y, key: p.key, turn: (Math.atan2(p.y, p.x) / (Math.PI * 2) + 1) % 1, hop: hops[i], r: 2 + Math.sqrt(graph.degree[i] ?? 0) * 0.7, target: i === target }] : [],
  )

  const style = getComputedStyle(canvas)
  const read = (name: string) => style.getPropertyValue(name).trim()
  const blend = (from: string, to: string) => gsap.utils.interpolate(read(from), read(to)) as (k: number) => string
  const sectors = Object.fromEntries(repo.regions.map((region) => [region.key, blend(DARK_COLOR_TOKENS[region.key], COLOR_TOKENS[region.key])]))
  const tint = (key: string, light: number) => sectors[key]!(light)
  const hotLight = read('--blue')
  const hotDark = read('--blue-on-dark')
  const font = read('--font-code')

  const total = nodes.filter((n) => (n.hop ?? 0) > 0).length

  function draw(v: RingView) {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const x = canvas.getContext('2d')!
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    x.setTransform(ratio, 0, 0, ratio, 0, 0)
    x.clearRect(0, 0, w, h)
    const { cx, cy, g, light, keep, hot } = v
    const cool = Math.min(1, hot * 2) * keep
    const accent = light > 0.5 ? hotLight : hotDark

    const trace = (points: Float32Array, amount: number, backwards = false) => {
      x.beginPath()
      const n = Math.max(2, Math.ceil(SAMPLES * amount))
      for (let i = 0; i < n; i++) {
        const j = backwards ? SAMPLES - 1 - i : i
        const px = cx + points[j * 2]! * g
        const py = cy + points[j * 2 + 1]! * g
        if (i) x.lineTo(px, py)
        else x.moveTo(px, py)
      }
      x.stroke()
    }

    x.lineCap = 'round'
    x.lineWidth = 1
    edges.forEach((edge) => {
      const f = smooth(0.12 + edge.delay * 0.7, 0.62 + edge.delay * 0.7, v.draw)
      if (f <= 0) return
      x.globalAlpha = mix(mix(0.45, 0.32, light), 0.14, cool)
      x.strokeStyle = tint(edge.key, light)
      trace(edge.points, f)
    })

    if (hot > 0 && keep > 0) {
      x.strokeStyle = accent
      edges.forEach((edge) => {
        if (!edge.hop) return
        const f = smooth((edge.hop - 1) * 0.17, (edge.hop - 1) * 0.17 + 0.32, hot)
        if (f <= 0) return
        x.globalAlpha = (0.95 * keep) / Math.sqrt(edge.hop)
        x.lineWidth = edge.hop === 1 ? 1.9 : 1.2
        trace(edge.points, f, true)
      })
    }

    const zoom = Math.max(0.75, g / 300)
    nodes.forEach((n) => {
      const f = smooth(n.turn * 0.5, n.turn * 0.5 + 0.2, v.draw)
      if (f <= 0) return
      const on = n.hop != null && keep > 0 && hot > n.hop * 0.17
      const lit = on || (n.target && hot > 0 && keep > 0)
      x.globalAlpha = f * mix(1, on || n.target ? 1 : 0.42, cool)
      x.fillStyle = lit ? accent : tint(n.key, light)
      x.beginPath()
      x.arc(cx + n.x * g, cy + n.y * g, (n.target && hot > 0 ? n.r + 3 * keep : n.r) * zoom * f, 0, 7)
      x.fill()
      if (n.target && hot > 0) {
        x.globalAlpha = keep
        x.lineWidth = 1.6
        x.strokeStyle = x.fillStyle
        x.beginPath()
        x.arc(cx + n.x * g, cy + n.y * g, (n.r + 9) * zoom, 0, 7)
        x.stroke()
      }
    })

    x.font = `600 ${Math.max(10, Math.min(13, g / 24)).toFixed(1)}px ${font}`
    x.textBaseline = 'middle'
    graph.arcs.forEach((arc, i) => {
      const f = smooth(i * 0.06, i * 0.06 + 0.45, v.draw)
      if (f <= 0) return
      x.globalAlpha = 0.8
      x.strokeStyle = tint(arc.key, light)
      x.lineWidth = 1.4
      x.beginPath()
      x.arc(cx, cy, g + 9, arc.from, mix(arc.from, arc.to, f))
      x.stroke()
      const c = Math.cos(arc.mid)
      const s = Math.sin(arc.mid)
      x.globalAlpha = f
      x.fillStyle = tint(arc.key, light)
      x.textAlign = Math.abs(c) < 0.25 ? 'center' : c > 0 ? 'left' : 'right'
      x.fillText(arc.label, cx + c * (g + 25), cy + s * (g + 25))
    })
    x.globalAlpha = 1
  }

  return { total, draw }
}
