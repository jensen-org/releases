<script setup lang="ts">
import { useTemplateRef } from 'vue'
import SiteButton from '@/components/shell/SiteButton.vue'
import GlassShape from '@/components/three/GlassShape.vue'
import { RELEASES_URL } from '@/lib/links'
import type { Release } from '@/types'
import data from '../../../data/release.json'
import { entrances, useMotion } from './motion'
import { flowZone } from './scroll'
import { gsap } from 'gsap'

const release = data as Release
const build = (format: Release['builds'][number]['format']) => release.builds.find((b) => b.format === format)

const SYSTEMS = [
  { name: 'macOS', note: 'Apple Silicon, signed and notarized', glass: 7, dark: true, builds: [{ format: 'dmg' as const, label: 'Download for Mac' }] },
  { name: 'Linux', note: 'x86_64, glibc 2.39 or newer', glass: 8, dark: false, builds: [{ format: 'deb' as const, label: 'Download .deb' }, { format: 'rpm' as const, label: 'Download .rpm' }] },
  { name: 'Windows', note: 'Not out yet', glass: 9, dark: true, builds: [] },
]

const root = useTemplateRef<HTMLElement>('root')

useMotion(root, () => {
  entrances(root.value!)
  const cards = root.value!.querySelector('.os')!
  gsap.from(cards.children, { y: 120, rotate: 1.2, autoAlpha: 0, duration: 1.5, ease: 'expo.out', stagger: 0.13, scrollTrigger: { trigger: cards, start: 'top 86%', once: true } })
  const zone = flowZone(root.value!)
  return zone.remove
})
</script>

<template>
  <section id="download" ref="root" class="dl sect">
    <div class="dl-head g2">
      <h2 data-in="0">Try it on your own code.</h2>
      <p data-in="160">Free for work use, with no account or telemetry. We run no server, so your code goes to the assistant and git host you connect.</p>
    </div>
    <div class="os">
      <div v-for="system in SYSTEMS" :key="system.name" :class="['os-card', { dk: system.dark }]">
        <div class="os-art" role="img" :aria-label="`3D glass symbol for ${system.name}`"><GlassShape :kind="system.glass" :size="0.36" :paper="!system.dark" host-selector=".os-card" /></div>
        <div class="os-text">
          <h3>{{ system.name }}</h3>
          <p>{{ system.note }}</p>
          <div class="os-actions">
            <SiteButton v-if="!system.builds.length" :href="RELEASES_URL" variant="secondary" class="on">Watch the releases</SiteButton>
            <template v-for="(entry, i) in system.builds" :key="entry.format">
              <SiteButton v-if="build(entry.format)" :href="build(entry.format)!.url" :variant="i ? 'secondary' : system.dark ? 'secondary' : 'primary'" :class="{ on: system.dark || i }">{{ entry.label }}</SiteButton>
              <SiteButton v-else variant="secondary" class="on" disabled>{{ entry.label }}</SiteButton>
            </template>
          </div>
          <p v-if="system.builds.some((entry) => !build(entry.format))" class="os-reason">
            {{ system.builds.filter((entry) => !build(entry.format)).map((entry) => `.${entry.format}`).join(' and ') }} not published for {{ release.version }} yet.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
