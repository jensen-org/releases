<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppFooter from './components/shell/AppFooter.vue'
import AppHeader from './components/shell/AppHeader.vue'
import PageSheet from './components/shell/PageSheet.vue'
import { useTitleScramble } from './components/motion/scramble'
import { useSmoothScroll } from './components/motion/scroll'
import './styles/motion.css'
import { usePageSeo } from './lib/head'

const route = useRoute()
useSmoothScroll()
useTitleScramble()
usePageSeo()
</script>

<template>
  <div class="page">
    <PageSheet />
    <a href="#main" class="skip-link">Skip to content</a>
    <AppHeader />
    <main id="main" tabindex="-1">
      <RouterView :key="route.path" />
    </main>
    <AppFooter />
  </div>
</template>
