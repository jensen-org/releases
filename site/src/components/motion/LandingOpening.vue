<script setup lang="ts">
import { defineAsyncComponent, hydrateOnIdle, onMounted, shallowRef, useTemplateRef } from 'vue'
import SiteButton from '@/components/shell/SiteButton.vue'
import ReliefShape from '@/components/three/ReliefShape.vue'
import HoldBar from './HoldBar.vue'
import { docTop, HEADER } from './motion'
import { useOpening } from './opening'
import { pickTarget } from './ringGraph'
import { scrollToY } from './scroll'

const LiveApp = defineAsyncComponent({ loader: () => import('@/components/app/LiveApp.vue'), hydrate: hydrateOnIdle() })

const root = useTemplateRef<HTMLElement>('root')
const stage = useTemplateRef<HTMLElement>('stage')
const lead = useTemplateRef<HTMLElement>('lead')
const frame = useTemplateRef<HTMLElement>('frame')
const graph = useTemplateRef<HTMLCanvasElement>('graph')
const count = useTemplateRef<HTMLElement>('count')
const app = useTemplateRef<HTMLElement>('app')
const gate = useTemplateRef<HTMLElement>('gate')
const cue = useTemplateRef<HTMLElement>('cue')
const hero = useTemplateRef<InstanceType<typeof ReliefShape>>('hero')

const target = shallowRef({ path: 'packages/core/money.ts', name: 'money.ts', total: 51 })
onMounted(() => (target.value = pickTarget()))

const { skip, retell } = useOpening({ root, stage, lead, frame, graph, target, count, app, gate, cue, hero: () => hero.value?.handle })

const digits = Array.from({ length: 11 }, (_, i) => i % 10)

function toDownload(event: MouseEvent) {
  const target = document.getElementById('download')
  if (!target) return
  event.preventDefault()
  scrollToY(docTop(target) - HEADER, true)
}
</script>

<template>
  <div ref="root" class="op">
    <div ref="stage" class="op-stage">
      <div ref="lead" class="op-lead g2">
        <div><h1>The AI IDE for large, complex codebases.</h1></div>
        <div>
          <p class="op-intro">Your agent edits one file and breaks another it never opened. After a while you lose track of where each feature lives. Jensen maps your imports and asks agents to plan before they build.</p>
          <div class="op-actions">
            <span class="op-buttons">
              <SiteButton href="#download" @click="toDownload">Download</SiteButton>
              <SiteButton to="/demo" variant="secondary">Try it here</SiteButton>
            </span>
            <span class="op-free">Free, for macOS and Linux</span>
          </div>
        </div>
      </div>
      <div ref="frame" class="op-frame">
        <div class="op-piece" role="img" aria-label="Rippled glass disc in 3D that turns as the app opens"><ReliefShape ref="hero" :kind="0" :size="0.42" host-selector=".op-stage" /></div>
        <div ref="count" class="op-count">
          <div class="op-cap">
            <div class="op-odo" aria-hidden="true">
              <span v-for="column in 2" :key="column" class="dg"><span data-digit><i v-for="(digit, i) in digits" :key="i">{{ digit }}</i></span></span>
            </div>
            <p class="op-depend"><span class="op-total">{{ target.total }} </span>other files depend on <br /><span class="op-mark">{{ target.name }}</span></p>
            <p class="op-sees">Your agent can ask for that list before editing.</p>
          </div>
        </div>
      </div>
      <div ref="app" class="op-app"><LiveApp @vue:mounted="retell" channel="main" height="var(--ide, min(760px, 80svh))" /></div>
      <canvas role="img" :aria-label="`Graph of the files that depend on ${target.name}`" ref="graph" class="op-graph"></canvas>
      <span ref="cue" class="op-cue">Scroll to open it</span>
      <div ref="gate" class="op-gate"><HoldBar label="Keep scrolling" @next="skip"><SiteButton to="/demo" variant="secondary">Demo</SiteButton></HoldBar></div>
    </div>
  </div>
</template>
