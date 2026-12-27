<script setup lang="ts">
import FanCards from '@/components/motion/FanCards.vue'
import { posts } from '@/content/posts'

const items = posts.map((post, index) => ({ key: post.slug, title: post.title, dark: index % 2 === 1 }))
</script>

<template>
  <section class="intro">
    <h1>Notes on how we build Jensen.</h1>
    <p>What we chose and what we threw away.</p>
  </section>
  <FanCards :items="items">
    <template #body="{ index }">
      <div class="card">
        <h2>{{ posts[index]!.title }}</h2>
        <p>{{ posts[index]!.summary }}</p>
        <RouterLink v-if="posts[index]!.ready" :to="`/blog/${posts[index]!.slug}`">Read the post</RouterLink>
        <span v-else class="soon">Coming soon</span>
      </div>
    </template>
  </FanCards>
</template>

<style scoped>
.intro { padding: 56px var(--page-pad) 32px; }
.intro h1 { font-size: clamp(38px, 5vw, 72px); margin: 0 0 12px; text-wrap: balance; }
.intro p { color: var(--muted); margin: 0; }
.card { padding: 28px; display: flex; flex-direction: column; gap: 16px; }
.card h2 { margin: 0; font-size: clamp(26px, 3.4vw, 46px); text-wrap: balance; }
.card p { margin: 0; max-width: 32em; }
.card a, .card a:hover { color: inherit; align-self: flex-start; padding: 6px 0; }
.soon { opacity: 0.7; }
</style>
