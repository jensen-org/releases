import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  CanvasTexture,
  DoubleSide,
  
  Mesh,
  NoBlending,
  ShaderMaterial,
  WebGLRenderer,
  type ShaderMaterialParameters,
} from 'three'
import {
  GLASS_VS, GROUND_FS, GROUND_VS, SHAPE_FS, SHAPE_VS, glassFragment,
} from './shaders'
import { NoWebGL } from './loop'
import { createAgentStage, type AgentView } from './agents'

export type Uniforms = Record<string, number | number[] | CanvasTexture | null>

const GRID = 254

function triangle(): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute('a', new BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2))
  g.setDrawRange(0, 3)
  return g
}

function sheet(): BufferGeometry {
  const R = GRID
  const v = new Float32Array((R + 1) * (R + 1) * 2)
  const x = new Uint16Array(R * R * 6)
  let k = 0
  for (let i = 0; i <= R; i++) for (let j = 0; j <= R; j++) { v[k++] = j / R * 2 - 1; v[k++] = i / R * 2 - 1 }
  k = 0
  for (let i = 0; i < R; i++) for (let j = 0; j < R; j++) {
    const a = i * (R + 1) + j, b = a + 1, d = a + R + 1, e = d + 1, s = (i < R / 2) === (j < R / 2)
    x[k++] = a; x[k++] = s ? e : b; x[k++] = s ? b : d; x[k++] = s ? a : b; x[k++] = s ? d : e; x[k++] = s ? e : d
  }
  const g = new BufferGeometry()
  g.setAttribute('a', new BufferAttribute(v, 2))
  g.setIndex(new BufferAttribute(x, 1))
  return g
}

function mesh(geometry: BufferGeometry, vertexShader: string, fragmentShader: string, names: string, extra: ShaderMaterialParameters): Mesh<BufferGeometry, ShaderMaterial> {
  const uniforms = Object.fromEntries(names.split(' ').map((n) => [n, { value: null }]))
  const m = new Mesh(geometry, new ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending: NoBlending, ...extra }))
  m.frustumCulled = false
  return m
}

export function createEngine() {
  const attributes: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'high-performance' }
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', attributes)
  if (!context) throw new NoWebGL('WebGL 2 context creation failed')
  const renderer = new WebGLRenderer({ ...attributes, canvas, context })
  renderer.autoClear = false
  renderer.setScissorTest(true)
  let shaderError: Error | null = null
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    shaderError = new Error(['Shader failed', gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].join('\n'))
  }

  let lost = false
  const restored = new Set<() => void>()
  const onLost = () => { lost = true; console.error('WebGL context lost') }
  const onRestored = () => { lost = false; restored.forEach((redraw) => redraw()) }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const camera = new Camera()
  const flat = triangle()
  const still = { depthTest: false, depthWrite: false }
  const ground = mesh(flat, GROUND_VS, GROUND_FS, 'V C S P E U K N', still)
  const shape = mesh(sheet(), SHAPE_VS, SHAPE_FS, 'A B X T F Q W M D K G H Y Z V L N C S', { side: DoubleSide })
  const glass = new Map<number, Mesh<BufferGeometry, ShaderMaterial>>()
  let stage: ReturnType<typeof createAgentStage> | null = null

  const compile = (object: Mesh<BufferGeometry, ShaderMaterial>) => {
    if (lost) return Promise.resolve()
    return renderer.compileAsync(object, camera)
  }
  const glassMesh = (kind: number) => {
    let m = glass.get(kind)
    if (!m) glass.set(kind, (m = mesh(flat, GLASS_VS, glassFragment(kind), 'V C L S T P X G', still)))
    return m
  }
  const agentStage = () => (stage ??= createAgentStage(renderer))

  function render(out: CanvasRenderingContext2D, W: number, H: number, passes: [Mesh<BufferGeometry, ShaderMaterial>, Uniforms][]): boolean {
    if (lost) return false
    frame(W, H)
    renderer.clearDepth()
    for (const [m, values] of passes) {
      for (const name in values) m.material.uniforms[name]!.value = values[name]
      m.material.uniformsNeedUpdate = true
      renderer.render(m, camera)
    }
    return copy(out, W, H)
  }

  function frame(W: number, H: number) {
    if (canvas.width < W || canvas.height < H) renderer.setSize(Math.max(canvas.width, W), Math.max(canvas.height, H), false)
    renderer.setViewport(0, 0, W, H)
    renderer.setScissor(0, 0, W, H)
  }

  function copy(out: CanvasRenderingContext2D, W: number, H: number) {
    if (shaderError) throw shaderError
    out.setTransform(1, 0, 0, 1, 0, 0)
    out.clearRect(0, 0, W, H)
    out.drawImage(canvas, 0, canvas.height - H, W, H, 0, 0, W, H)
    return true
  }

  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = lost = true
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
    for (const m of [ground, shape, ...glass.values()]) {
      m.geometry.dispose()
      m.material.dispose()
    }
    stage?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }

  if (import.meta.hot) {
    const scope = globalThis as { disposeThree?: () => void }
    scope.disposeThree?.()
    scope.disposeThree = dispose
  }

  return {
    restored,
    dispose,
    ready: {
      relief: () => Promise.all([compile(ground), compile(shape)]),
      glass: (kind: number) => compile(glassMesh(kind)),
      agent: () => (lost ? Promise.resolve() : agentStage().ready()),
    },
    relief(out: CanvasRenderingContext2D, W: number, H: number, back: Uniforms, front: Uniforms | null) {
      return render(out, W, H, front ? [[ground, back], [shape, front]] : [[ground, back]])
    },
    glass(out: CanvasRenderingContext2D, W: number, H: number, kind: number, values: Uniforms) {
      return render(out, W, H, [[glassMesh(kind), values]])
    },
    agent(out: CanvasRenderingContext2D, W: number, H: number, view: AgentView) {
      if (lost) return false
      frame(W, H)
      agentStage().render(view)
      return copy(out, W, H)
    },
  }
}

export type Engine = ReturnType<typeof createEngine>
