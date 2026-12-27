<script setup lang="ts">
import { defineAsyncComponent, hydrateOnIdle, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/shell/AppFooter.vue'
import AppHeader from './components/shell/AppHeader.vue'
import './styles/motion.css'
import { usePageSeo } from './lib/head'

const PageSheet = defineAsyncComponent({ loader: () => import('./components/shell/PageSheet.vue'), hydrate: hydrateOnIdle() })
const PageMotion = defineAsyncComponent(() => import('./components/motion/PageMotion.vue'))

const route = useRoute()
const mounted = ref(false)
onMounted(() => (mounted.value = true))
usePageSeo()
</script>

<template>
  <div class="page">
    <PageSheet />
    <PageMotion v-if="mounted" />
    <a href="#main" class="skip-link">Skip to content</a>
    <AppHeader />
    <main id="main" tabindex="-1">
      <RouterView :key="route.path" />
    </main>
    <AppFooter />
  </div>
</template>
