<script setup lang="ts">
import { Relief } from '../../three/pieces'
import { usePiece } from '../../three/usePiece'
import ThreeFailure from './ThreeFailure.vue'
import type { ReliefHandle } from '../../types'

const props = withDefaults(defineProps<{ kind: number; size?: number; cx?: number; cy?: number; paper?: boolean; hostSelector?: string }>(), {
  size: 0.42,
  cx: 0.5,
  cy: 0.5,
  hostSelector: undefined,
})

const piece = new Relief(props)
const handle: ReliefHandle = piece
const { failure } = usePiece(piece, props)

defineExpose({ handle })
</script>

<template>
  <ThreeFailure v-if="failure" :message="failure" :paper="paper" />
  <canvas v-else ref="canvas" class="piece" :class="{ paper }" :data-relief="kind" :data-paper="paper || undefined" role="img" aria-label="3D black surface with raised glossy ridges that follow the pointer" />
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
