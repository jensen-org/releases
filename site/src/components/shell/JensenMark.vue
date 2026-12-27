<script setup lang="ts">
import small from '@/assets/mark-small.path?raw'
import large from '@/assets/mark.path?raw'

defineProps<{ size: number }>()
</script>

<template>
  <svg aria-hidden="true" :width="size" :height="size" viewBox="8 10 277 277" fill="currentColor">
    <path :d="(size < 34 ? small : large).trim()" />
  </svg>
</template>
