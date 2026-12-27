import { useEventListener, useIntersectionObserver, usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'
import { acquireEngine, addPiece, describeFailure, motionPaused, releaseEngine, removePiece, wake } from './loop'
import type { Piece, PieceOptions } from './pieces'

export function usePiece(piece: Piece, props: Partial<PieceOptions> & { hostSelector?: string }) {
  const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
  const host = shallowRef<Element | null>(null)
  const failure = ref<string | null>(null)
  const motion = usePreferredReducedMotion()
  let dead = false
  let loading: Promise<void> | null = null
  let stopRestore = () => {}

  piece.onFail = (error) => {
    console.error(error)
    failure.value = describeFailure(error)
  }
  watchEffect(() => {
    piece.reduced = motion.value === 'reduce'
    if (motion.value === 'reduce' || motionPaused.value) piece.leave()
    wake()
  })
  watch(() => props.kind, (kind) => {
    piece.to(kind!)
    wake()
  })
  for (const key of ['size', 'cx', 'cy', 'paper'] as const) {
    watch(() => props[key], (value) => {
      Object.assign(piece, { [key]: value })
      piece.redraw()
      wake()
    })
  }

  useIntersectionObserver(canvas, (entries) => {
    piece.seen = entries[entries.length - 1]!.isIntersecting
    if (piece.seen && piece.still) piece.redraw()
    wake()
  })
  useResizeObserver(canvas, wake)

  function interact(change: () => void) {
    if (piece.still) return
    change()
    wake()
  }
  useEventListener(host, 'pointermove', (e: PointerEvent) => interact(() => piece.move(e)))
  useEventListener(host, 'pointerleave', () => interact(() => piece.leave()))
  useEventListener(host, 'click', (e: MouseEvent) => interact(() => piece.click(e)))

  async function load() {
    const engine = await acquireEngine()
    if (dead) return
    await piece.prepare(engine)
    if (dead) return
    const restore = () => {
      piece.redraw()
      wake()
    }
    engine.restored.add(restore)
    stopRestore = () => engine.restored.delete(restore)
    addPiece(engine, piece)
  }

  const near = useIntersectionObserver(canvas, (entries) => {
    if (loading || !entries[entries.length - 1]!.isIntersecting) return
    near.stop()
    loading = load().catch((error: unknown) => piece.fail(error))
  }, { rootMargin: '50% 0px' })

  onMounted(() => {
    const c = canvas.value!
    piece.canvas = c
    piece.out = c.getContext('2d')
    host.value = (props.hostSelector ? c.closest(props.hostSelector) : null) ?? c
  })

  onBeforeUnmount(() => {
    dead = true
    stopRestore()
    removePiece(piece)
    loading?.then(releaseEngine)
    piece.canvas = piece.out = null
  })

  return { failure }
}
