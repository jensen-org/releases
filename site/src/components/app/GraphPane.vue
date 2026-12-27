<script setup lang="ts">
import { GripVertical, Maximize } from '@lucide/vue'
import { useEventListener, usePointerSwipe } from '@vueuse/core'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent } from 'd3-zoom'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Ring } from '../../demo'
import { useIde } from './useIde'

const { s, repo, narrow, ring, light, choose, openFile, doAsk } = useIde()

const canvas = ref<HTMLCanvasElement>()
const view = shallowRef(zoomIdentity)
const pan = zoom<HTMLCanvasElement, unknown>()
  .scaleExtent([0.6, 3])
  .clickDistance(4)
  .touchable(() => false)
  .filter((event: MouseEvent) => event.type === 'mousedown' && !event.button)
  .on('zoom', ({ transform }: D3ZoomEvent<HTMLCanvasElement, unknown>) => {
    view.value = transform
    ring.value?.setView(transform.x, transform.y, transform.k)
  })

const moveTo = (x: number, y: number, k: number) => select(canvas.value!).call(pan.transform, zoomIdentity.translate(x, y).scale(k))
const zoomBy = (factor: number) => moveTo(view.value.x, view.value.y, Math.max(0.6, Math.min(3, view.value.k * factor)))
const fit = () => moveTo(0, 0, 1)

let origin = zoomIdentity
const swipe = usePointerSwipe(canvas, {
  threshold: 4,
  pointerTypes: ['touch', 'pen'],
  onSwipeStart: () => { origin = view.value },
  onSwipe: () => moveTo(origin.x - swipe.distanceX.value, origin.y, origin.k),
})

useEventListener(canvas, 'pointermove', (event: PointerEvent) => { if (!event.buttons) ring.value?.point(event) })
useEventListener(canvas, 'pointerleave', () => ring.value?.point(null))
useEventListener(canvas, 'click', (event: MouseEvent) => {
  const id = ring.value?.pick(event)
  if (id == null) return
  if (s.page === 'code' && !narrow.value) openFile(id)
  else choose(id, 'impact')
})

onMounted(() => {
  ring.value = new Ring(canvas.value!, { repo: repo.value, onHover: (id) => { s.hoverId = id } })
  select(canvas.value!).call(pan)
  light()
})
watch(repo, () => { s.hoverId = null })
onBeforeUnmount(() => {
  select(canvas.value!).on('.zoom', null)
  ring.value?.destroy()
  ring.value = null
})

const label = computed(() => {
  const visible = repo.value.files.filter((f) => !f.hidden)
  const hovered = s.hoverId === null ? null : repo.value.files[s.hoverId]
  return hovered ? hovered.path : `${visible.length} files, ${visible.reduce((n, f) => n + f.imports.length, 0)} imports`
})

const picked = computed(() => {
  if (s.sel === null) return null
  const { files, reach } = repo.value
  const f = files[s.sel]!
  const r = reach(s.sel, s.mode)
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const text = s.mode === 'impact'
    ? r.count ? `${plural(r.count, 'dependent')}, ${plural(r.depth, 'hop')}, ${plural(r.regions, 'region')}` : 'Nothing imports this file'
    : s.mode === 'callers' ? `${plural(r.count, 'file')} import it directly`
      : s.mode === 'dependencies' ? `Imports ${plural(r.count, 'file')}` : 'Best match in the graph'
  return { id: f.id, path: f.path, region: f.region, text }
})

function clear() {
  s.matches = null
  s.ask = ''
  choose(null)
}
</script>

<template>
  <div data-pane="1" class="card graph">
    <div class="graph-head">
      <GripVertical aria-hidden="true" class="grip" :size="14" />
      <span class="tabbtn sel">Graph</span>
      <span class="graph-label">{{ label }}</span>
    </div>
    <div class="graph-stage">
      <canvas ref="canvas" data-graph="1" role="img" aria-label="Radial graph of the demo repository. Every dot is a file, every curve an import." />
      <div class="zoom">
        <Button unstyled class="h zoombtn" aria-label="Zoom in" @click="zoomBy(1.3)">+</Button>
        <Button unstyled class="h zoombtn" aria-label="Zoom out" @click="zoomBy(1 / 1.3)">−</Button>
        <Button unstyled class="h zoombtn" aria-label="Fit to screen" @click="fit"><Maximize aria-hidden="true" :size="13" :stroke-width="2.4" /></Button>
      </div>
    </div>
    <div v-if="picked" class="in picked">
      <span class="grow min0"><span :class="['picked-path', `r-${picked.region}`]">{{ picked.path }}</span><span class="picked-text">{{ picked.text }}</span></span>
      <Button unstyled class="g compact" @click="openFile(picked.id)">Open</Button>
      <Button unstyled class="clear" aria-label="Clear selection" @click="clear">×</Button>
    </div>
    <div class="ask">
      <div v-if="s.matches" class="matches"><Button v-for="m in s.matches" :key="m.name" unstyled class="h match" :disabled="m.id === null" @click="m.id !== null && choose(m.id, m.mode)">{{ m.name }}</Button></div>
      <div class="ask-row"><InputText v-model="s.ask" unstyled class="field ask-input" aria-label="Ask Jensen about the code" placeholder="Ask Jensen: what breaks if I change session.ts?" @keydown.enter="doAsk" /><Button unstyled class="g compact" @click="doAsk">Trace</Button></div>
    </div>
  </div>
</template>
