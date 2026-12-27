<script setup lang="ts">
import SiteButton from '../shell/SiteButton.vue'

defineProps<{ message: string; paper?: boolean }>()

const reload = () => window.location.reload()
</script>

<template>
  <div class="failure" :class="{ paper }">
    <div class="failure-note" role="status">
      <p>{{ message }}</p>
      <SiteButton @click="reload">Reload</SiteButton>
    </div>
  </div>
</template>

<style scoped>
.failure {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: end;
  padding: 16px;
  background: var(--ink);
  color: var(--on-dark-muted);
}

.failure.paper {
  background: var(--surface);
  color: var(--muted);
}

.failure-note {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: end;
  gap: 8px;
  max-width: 26em;
  font-size: 13px;
  text-align: right;
}

.failure-note p {
  margin: 0;
}
</style>
