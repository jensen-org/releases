<script setup lang="ts">
import { ArrowDown } from '@lucide/vue'
import Button from 'primevue/button'

defineProps<{ label: string }>()
defineEmits<{ next: [] }>()
</script>

<template>
  <div class="hold-bar">
    <span class="hold-text">This demo works. Go ahead and try it.</span>
    <slot />
    <Button unstyled class="hold-skip" @click="$emit('next')">
      <span>{{ label }}</span>
      <span class="hold-track" aria-hidden="true"><i data-bar></i></span>
      <ArrowDown :size="18" aria-hidden="true" />
    </Button>
  </div>
</template>
