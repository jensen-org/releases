<script setup lang="ts">
import { AUTHOR_URL, REPO_URL } from '@/lib/links'
import release from '../../../data/release.json'
import JensenMark from './JensenMark.vue'
</script>

<template>
  <footer class="foot">
    <RouterLink to="/" class="home" aria-label="Jensen, home"><JensenMark :size="20" />Jensen</RouterLink>
    <span class="ver">{{ release.version }}, public beta</span>
    <span class="end">
      <a :href="REPO_URL">GitHub</a>
      <a :href="AUTHOR_URL">pallandir</a>
      <RouterLink to="/privacy">Privacy</RouterLink>
      <RouterLink to="/terms">Terms</RouterLink>
      <RouterLink to="/license">License</RouterLink>
      <RouterLink to="/legal">Legal</RouterLink>
    </span>
  </footer>
</template>

<style scoped>
@import '../../styles/breakpoints.css';
.foot { display: flex; align-items: center; gap: 14px; min-height: 48px; padding: 0 var(--page-pad) env(safe-area-inset-bottom); border-top: 1px solid var(--rule); font-size: 14px; color: var(--muted); flex-wrap: wrap; }
.home { display: flex; align-items: center; gap: 8px; font-weight: 500; text-decoration: none; min-height: 32px; }
.end { margin-left: auto; display: flex; gap: 16px; flex-wrap: wrap; }
.end a { display: inline-block; padding: 6px 0; }
@media (--lt-420) { .ver { display: none; } }
</style>
