<script setup lang="ts">
import { Pause, Play } from '@lucide/vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import Button from 'primevue/button'
import { watch } from 'vue'
import { motionPaused } from '@/three/loop'

const preference = usePreferredReducedMotion()
watch(motionPaused, (paused) => document.documentElement.classList.toggle('motion-paused', paused))
</script>

<template>
  <Button v-if="preference !== 'reduce'" unstyled class="motion-toggle" :aria-label="motionPaused ? 'Play motion' : 'Pause motion'" :title="motionPaused ? 'Play motion' : 'Pause motion'" @click="motionPaused = !motionPaused">
    <Play v-if="motionPaused" :size="18" aria-hidden="true" />
    <Pause v-else :size="18" aria-hidden="true" />
  </Button>
</template>
