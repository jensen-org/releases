<script setup lang="ts">
import { Glass, type GlassHandle } from '../../three/pieces'
import { usePiece } from '../../three/usePiece'
import ThreeFailure from './ThreeFailure.vue'

const props = withDefaults(defineProps<{ kind: number; size?: number; cx?: number; cy?: number; paper?: boolean; hostSelector?: string }>(), {
  size: 0.34,
  cx: 0.5,
  cy: 0.5,
  hostSelector: undefined,
})

const piece = new Glass(props)
const handle: GlassHandle = piece
const { failure } = usePiece(piece, props)

defineExpose({ handle })
</script>

<template>
  <ThreeFailure v-if="failure" :message="failure" :paper="paper" />
  <canvas v-else ref="canvas" class="piece" :class="{ paper }" :data-glass="kind" :data-paper="paper || undefined" role="img" aria-label="3D sculpture of smooth ridged glass" />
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

.paper {
  background: var(--surface);
}
</style>
