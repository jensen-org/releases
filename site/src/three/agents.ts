import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, PerspectiveCamera, QuadraticBezierCurve, ShaderMaterial,
  Vector2, type WebGLRenderer,
} from 'three'
import { AGENT_FS, AGENT_VS } from './shaders'

export interface AgentView {
  w: number
  h: number
  cx: number
  cy: number
  S: number
  rx: number
  ry: number
  lean: number[]
  weights: number[]
}

type Sdf = (x: number, y: number) => number

interface Form {
  outline: Sdf
  depth: number
  bevel: number
}

const AROUND = 960
const BEVEL_STEPS = 10
const RIDGE_FADE = 0.025
const DISTANCE = 9

const SPOKES: [number, number][] = [[94, 1.1], [63, 1.02], [33, 0.96], [7, 1.08], [-22, 0.95], [-54, 1], [-81, 1.04], [-112, 0.97], [-146, 0.93], [176, 1.06], [147, 0.93], [121, 1]]

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

function capsule(x: number, y: number, length: number, r1: number, r2: number): number {
  const px = Math.abs(x), b = (r1 - r2) / length, a = Math.sqrt(1 - b * b), k = -b * px + a * y
  if (k < 0) return Math.hypot(px, y) - r1
  if (k > a * length) return Math.hypot(px, y - length) - r2
  return a * px + b * y - r1
}

function spokes(list: [number, number][], r1: number, r2: number, k: number, core: number): Sdf {
  const turned = list.map(([angle, length]) => ({ c: Math.cos(angle * Math.PI / 180), s: Math.sin(angle * Math.PI / 180), length: length - r2 }))
  return (x, y) => turned.reduce((d, t) => smin(d, capsule(x * t.s - y * t.c, x * t.c + y * t.s, t.length, r1, r2), k), Math.hypot(x, y) - core)
}

function polygon(points: [number, number][], round: number): Sdf {
  const v = points.map(([x, y]) => new Vector2(x, y))
  return (x, y) => {
    let d = Infinity
    let sign = 1
    for (let i = 0, j = v.length - 1; i < v.length; j = i, i++) {
      const a = v[i]!, b = v[j]!
      const ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y
      const h = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)))
      d = Math.min(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2)
      const above = y >= a.y, below = y < b.y, left = ex * wy > ey * wx
      if ((above && below && left) || (!above && !below && !left)) sign = -sign
    }
    return sign * Math.sqrt(d) - round
  }
}

const NOTCH = new QuadraticBezierCurve(new Vector2(0.16, -0.443), new Vector2(0, -0.34), new Vector2(-0.16, -0.443)).getPoints(24).map((p): [number, number] => [p.x, p.y])

const turned = (f: Sdf, angle: number): Sdf => {
  const c = Math.cos(angle), s = Math.sin(angle)
  return (x, y) => f(x * c - y * s, x * s + y * c)
}

const FORMS: Form[] = [
  { outline: spokes(SPOKES, 0.064, 0.096, 0.07, 0.26), depth: 0.19, bevel: 0.034 },
  { outline: (x, y) => Math.hypot(x, y) - 0.98, depth: 0.17, bevel: 0.09 },
  { outline: spokes([[90, 1.16], [0, 1.02], [-90, 1.16], [180, 1.02]], 0.32, 0.09, 0.36, 0.2), depth: 0.17, bevel: 0.062 },
  { outline: polygon(Array.from({ length: 6 }, (_, i): [number, number] => [Math.cos((i + 0.5) * Math.PI / 3) * 0.94, Math.sin((i + 0.5) * Math.PI / 3) * 0.94]), 0.12), depth: 0.17, bevel: 0.09 },
  { outline: turned(polygon([[0, 0.98], [0.8, -0.74], ...NOTCH, [-0.8, -0.74]], 0.1), 0.62), depth: 0.17, bevel: 0.07 },
  { outline: polygon([[0, 1.04], [0.66, 0], [0, -1.04], [-0.66, 0]], 0.11), depth: 0.19, bevel: 0.08 },
]

type Ring = { side: 1 | -1; a: number; rim: number; centre: boolean }

const half = (side: 1 | -1): Ring[] => [
  { side, a: 0, rim: 1, centre: true },
  { side, a: 0, rim: 1, centre: false },
  ...Array.from({ length: BEVEL_STEPS + 1 }, (_, i) => ({ side, a: i / BEVEL_STEPS * Math.PI / 2, rim: 0, centre: false })),
]
const SECTION: Ring[] = [...half(1), ...half(-1).reverse()]

function build({ outline, depth, bevel }: Form) {
  const position = new Float32Array(AROUND * SECTION.length * 3)
  const normal = new Float32Array(position.length)
  const e = 1e-4
  let k = 0
  for (let i = 0; i < AROUND; i++) {
    const angle = i / AROUND * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle)
    let low = 0, high = 1.8
    for (let n = 0; n < 24; n++) {
      const mid = (low + high) / 2
      if (outline(c * mid, s * mid) < 0) low = mid
      else high = mid
    }
    const x = c * low, y = s * low
    let nx = outline(x + e, y) - outline(x - e, y), ny = outline(x, y + e) - outline(x, y - e)
    const length = Math.hypot(nx, ny)
    nx /= length
    ny /= length
    for (const { side, a, rim, centre } of SECTION) {
      const sin = Math.sin(a), cos = Math.cos(a)
      const inset = bevel * (1 - sin) + rim * RIDGE_FADE
      position.set(centre ? [0, 0, depth * side] : [x - nx * inset, y - ny * inset, (depth - bevel * (1 - cos)) * side], k)
      normal.set([nx * sin, ny * sin, cos * side], k)
      k += 3
    }
  }
  return { position: new BufferAttribute(position, 3), normal: new BufferAttribute(normal, 3) }
}

function solid(): BufferGeometry {
  const forms = FORMS.map(build)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', forms[0]!.position.clone())
  geometry.setAttribute('normal', forms[0]!.normal.clone())
  geometry.morphAttributes.position = forms.map((f) => f.position)
  geometry.morphAttributes.normal = forms.map((f) => f.normal)
  const n = SECTION.length
  geometry.setAttribute('rim', new BufferAttribute(Float32Array.from({ length: AROUND * n }, (_, v) => SECTION[v % n]!.rim), 1))
  const index: number[] = []
  for (let i = 0; i < AROUND; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, b = a + 1, c = (i + 1) % AROUND * n + j, d = c + 1
      index.push(a, b, c, b, d, c)
    }
  }
  geometry.setIndex(index)
  return geometry
}

export function createAgentStage(renderer: WebGLRenderer) {
  renderer.setClearAlpha(0)
  const material = new ShaderMaterial({
    vertexShader: AGENT_VS,
    fragmentShader: AGENT_FS,
    side: DoubleSide,
    uniforms: {
      E: { value: [] },
      R: { value: SPOKES.flatMap(([angle, length]) => [-angle * Math.PI / 180, length - 0.11]) },
      L: { value: [0, 0] },
    },
  })
  const body = new Mesh(solid(), material)
  body.frustumCulled = false
  const camera = new PerspectiveCamera(30, 1, 0.1, 40)
  camera.position.z = DISTANCE

  return {
    ready: () => renderer.compileAsync(body, camera),
    render({ w, h, cx, cy, S, rx, ry, lean, weights }: AgentView) {
      camera.fov = 2 * Math.atan(h / S / 2 / DISTANCE) * 180 / Math.PI
      camera.aspect = w / h
      camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h)
      body.rotation.set(rx, ry, 0)
      body.morphTargetInfluences = weights
      material.uniforms.E!.value = weights
      material.uniforms.L!.value = lean
      renderer.clear()
      renderer.render(body, camera)
    },
    dispose() {
      body.geometry.dispose()
      material.dispose()
    },
  }
}
