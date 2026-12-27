<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { gsap } from 'gsap'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { START_LOCATION, useRouter } from 'vue-router'
import { pauseScroll, resumeScroll } from '@/components/motion/scroll'
import JensenMark from './JensenMark.vue'

const sheet = ref<HTMLElement | null>(null)
const router = useRouter()
const reduced = usePreferredReducedMotion()
let timeline: gsap.core.Timeline | undefined
let covered = false
let undo: (() => void)[] = []

const label = () => sheet.value!.firstElementChild!

function cover() {
  return new Promise<void>((resolve) => {
    timeline?.kill()
    covered = true
    pauseScroll()
    gsap.set(label(), { clearProps: 'all' })
    timeline = gsap
      .timeline({ onComplete: resolve, onInterrupt: resolve })
      .set(sheet.value, { visibility: 'visible' })
      .fromTo(sheet.value, { clipPath: 'inset(46% 44% 46% 44% round 28px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.05, ease: 'expo.inOut' }, 0)
      .to(sheet.value, { opacity: 1, duration: 0.25 }, 0)
      .fromTo(label(), { scale: 0.7 }, { scale: 1, duration: 1.05, ease: 'expo.inOut' }, 0)
  })
}

function uncover() {
  if (!covered) return
  covered = false
  resumeScroll()
  timeline?.kill()
  timeline = gsap
    .timeline()
    .to(label(), { yPercent: -160, autoAlpha: 0, duration: 0.7, ease: 'power3.in' }, 0.1)
    .to(sheet.value, { clipPath: 'inset(0% 0% 100% 0% round 36px)', duration: 1.05, ease: 'expo.inOut' }, 0.15)
    .set(sheet.value, { visibility: 'hidden' })
}

onMounted(() => {
  undo = [
    router.beforeEach((to, from) => (from === START_LOCATION || to.path === from.path || reduced.value === 'reduce' ? true : cover().then(() => true))),
    router.afterEach(() => void requestAnimationFrame(() => requestAnimationFrame(uncover))),
    router.onError(uncover),
  ]
})
onBeforeUnmount(() => {
  undo.forEach((remove) => remove())
  timeline?.kill()
})
</script>

<template>
  <div ref="sheet" class="sheet" aria-hidden="true">
    <span class="sheet-label"><JensenMark :size="58" />Jensen</span>
  </div>
</template>

<style scoped>
.sheet { position: fixed; inset: 0; z-index: var(--z-sheet); pointer-events: none; background: var(--ink); visibility: hidden; display: grid; place-items: center; }
.sheet-label { display: flex; align-items: center; gap: 18px; color: var(--on-dark); font-weight: 500; font-size: 52px; letter-spacing: -0.045em; }
</style>
