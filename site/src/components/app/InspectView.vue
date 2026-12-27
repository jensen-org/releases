<script setup lang="ts">
import { computed } from 'vue'
import { useIde } from './useIde'

const { s, changed } = useIde()

const sec = (ms: number) => `${(ms / 1000).toFixed(1)}s`
const tiles = computed(() => [['TOOL CALLS', s.tools], ['FILES CHANGED', changed.value.length], ['AGENT TIME', sec(s.planMs + s.buildMs)], ['COMMITS', s.done]] as const)
const flex = (ms: number) => ({ flexGrow: Math.max(1, Math.round(ms / 100)) })
</script>

<template>
  <div class="insp">
    <div class="box"><span class="box-label">SUMMARY</span><span class="soft">{{ s.stage === 'idle' ? 'Nothing has run yet.' : `Measured on your run, just now. The agent worked for ${sec(s.planMs + s.buildMs)} and waited on you for ${sec(s.waitMs)}.` }}</span></div>
    <div class="insp-tiles">
      <div v-for="[label, value] in tiles" :key="label" class="box tile"><span class="tile-label">{{ label }}</span><span class="tile-value">{{ value }}</span></div>
    </div>
    <div class="box times">
      <span class="strong">Where the time went</span>
      <div aria-hidden="true" class="bars"><span class="bar plan-bar" :style="flex(s.planMs)" /><span class="bar build-bar" :style="flex(s.buildMs)" /><span class="bar wait-bar" :style="flex(s.waitMs)" /></div>
      <div class="times-legend"><span><span class="t-plan">Planning</span> {{ sec(s.planMs) }}</span><span><span class="t-build">Building</span> {{ sec(s.buildMs) }}</span><span><span class="t-wait">Waiting on you</span> {{ sec(s.waitMs) }}</span></div>
    </div>
  </div>
</template>
