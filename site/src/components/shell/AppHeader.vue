<script setup lang="ts">
import { onKeyStroke } from '@vueuse/core'
import Button from 'primevue/button'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MotionToggle from '../motion/MotionToggle.vue'
import JensenMark from './JensenMark.vue'
import { NAV } from './nav'

const open = ref(false)
const route = useRoute()
watch(() => route.fullPath, () => (open.value = false))
onKeyStroke('Escape', () => (open.value = false))
</script>

<template>
  <header class="top">
    <RouterLink to="/" class="brand" aria-label="Jensen, home"><JensenMark :size="30" /><span>Jensen</span></RouterLink>
    <MotionToggle />
    <nav aria-label="Main" class="links">
      <RouterLink v-for="item in NAV" :key="item.label" :to="item.to" class="ln">{{ item.label }}</RouterLink>
    </nav>
    <Button unstyled class="burger" :aria-expanded="open" aria-controls="menu" @click="open = !open">{{ open ? 'Close' : 'Menu' }}</Button>
    <nav v-show="open" id="menu" aria-label="Menu" class="menu">
      <RouterLink v-for="item in NAV" :key="item.label" :to="item.to" class="mi">{{ item.label }}</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
@import '../../styles/breakpoints.css';
.top { position: sticky; top: 0; z-index: var(--z-header); height: var(--header-h); background: var(--paper); display: flex; align-items: center; justify-content: space-between; padding: 0 var(--page-pad); font-size: 16px; }
.brand { display: flex; align-items: center; gap: 10px; padding: 8px 0; min-height: 44px; font-weight: 500; font-size: 18px; letter-spacing: -0.02em; text-decoration: none; }
.links { display: flex; justify-content: flex-end; gap: clamp(20px, 2.2vw, 34px); }
.links a { text-decoration: none; padding: 17px 0; }
.burger { display: none; background: none; border: 0; color: var(--ink); font-weight: 500; font-size: 16px; height: 44px; min-width: 44px; padding: 0; }
.menu { display: none; }
@media (--lt-700) {
  .links { display: none; }
  .burger { display: block; }
  .menu { display: flex; flex-direction: column; position: absolute; left: 0; right: 0; top: var(--header-h); background: var(--paper); border-bottom: 1px solid var(--rule); padding: 4px var(--page-pad) 20px; max-height: calc(100dvh - var(--header-h)); overflow-y: auto; }
  .mi { padding: 13px 0; border-top: 1px solid var(--rule); font-weight: 500; font-size: 30px; line-height: 1.2; letter-spacing: -0.035em; text-decoration: none; }
  .mi:first-child { border-top: 0; }
  .mi[aria-current] { color: var(--muted); }
}
</style>
