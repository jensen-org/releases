<script setup lang="ts">
import { ref, watch } from 'vue'
import { Agent, type GlassHandle } from '../../three/pieces'
import { wake } from '../../three/loop'
import { usePiece } from '../../three/usePiece'
import ThreeFailure from './ThreeFailure.vue'

const props = withDefaults(defineProps<{ index: number; hostSelector?: string }>(), {
  hostSelector: undefined,
})

const MARKS = [
  'starburst standing for Claude Code',
  'ridged disc standing for Codex',
  'four point sparkle standing for Gemini CLI',
  'hexagon standing for OpenCode',
  'arrowhead standing for Hermes',
  'diamond standing for Antigravity',
]

const shown = ref(Math.max(0, props.index))
const piece = new Agent(shown.value)
const handle: GlassHandle = piece
const { failure } = usePiece(piece, props)
watch(() => props.index, (index) => {
  if (index < 0) return
  shown.value = index
  piece.to(index)
  wake()
})

defineExpose({ handle })
</script>

<template>
  <ThreeFailure v-if="failure" :message="failure" />
  <canvas v-else ref="canvas" class="piece" :data-agent-shape="index" role="img" :aria-label="`3D black ${MARKS[shown]}`" />
</template>

<style scoped>
.piece {
  display: block;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: var(--ink);
}
</style>
