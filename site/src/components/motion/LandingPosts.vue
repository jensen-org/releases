<script setup lang="ts">
import { gsap } from 'gsap'
import { useTemplateRef, type ComponentPublicInstance } from 'vue'
import SiteButton from '@/components/shell/SiteButton.vue'
import GlassShape from '@/components/three/GlassShape.vue'
import { posts } from '@/content/posts'
import FanCards from './FanCards.vue'
import { entrances, useMotion } from './motion'

const shown = posts.slice(0, 4)
const items = shown.map((post, i) => ({ key: post.slug, title: post.title, dark: i % 2 === 0 }))
const root = useTemplateRef<HTMLElement>('root')
const shapes: (InstanceType<typeof GlassShape> | null)[] = []

useMotion(root, () => entrances(root.value!))

const keep = (el: Element | ComponentPublicInstance | null, i: number) => (shapes[i] = el as InstanceType<typeof GlassShape> | null)

function turn(open: number[], position: number) {
  open.forEach((weight, i) => {
    const handle = shapes[i]?.handle
    if (!handle) return
    handle.off = weight <= 0.002
    handle.yaw = gsap.utils.clamp(-1.2, 1.2, (1 - weight) * (i < position ? -1.2 : 1.2))
  })
}
</script>

<template>
  <section ref="root" class="posts">
    <FanCards :items="items" @turn="turn">
      <template #head>
        <div class="posts-head wrap">
          <h2 data-in="0">Notes on how it’s built.</h2>
          <SiteButton to="/blog" variant="secondary">All posts</SiteButton>
        </div>
      </template>
      <template #body="{ index }">
        <RouterLink :to="shown[index]!.ready ? `/blog/${shown[index]!.slug}` : '/blog'" class="post">
          <span class="post-pin">
            <span class="dup">{{ shown[index]!.title }}</span>
            <span class="post-summary">{{ shown[index]!.summary }}</span>
          </span>
          <span class="post-art" role="img" aria-label="3D glass object illustrating the post"><GlassShape :ref="(el) => keep(el, index)" :kind="index" :size="0.36" :paper="index % 2 === 1" host-selector=".fan-leaf" /></span>
        </RouterLink>
      </template>
    </FanCards>
  </section>
</template>
