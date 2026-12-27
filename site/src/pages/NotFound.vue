<script setup lang="ts">
import SiteButton from '@/components/shell/SiteButton.vue'
</script>

<template>
  <section class="lost">
    <h1>This page does not exist.</h1>
    <p>The address may be old or mistyped.</p>
    <SiteButton to="/">Go to the home page</SiteButton>
  </section>
</template>

<style scoped>
.lost { min-height: 60svh; padding: 96px var(--page-pad); display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
h1 { font-size: clamp(34px, 5vw, 60px); margin: 0; }
p { color: var(--muted); margin: 0; }
</style>
