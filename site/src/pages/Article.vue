<script setup lang="ts">
import { computed } from 'vue'
import { articles } from '@/content/articles'
import { posts } from '@/content/posts'
import NotFound from './NotFound.vue'

const props = defineProps<{ slug: string }>()
const post = computed(() => posts.find((entry) => entry.slug === props.slug))
const body = computed(() => articles[props.slug])
</script>

<template>
  <NotFound v-if="!post" />
  <article v-else class="article">
    <p class="back"><RouterLink to="/blog">All posts</RouterLink></p>
    <h1>{{ post.title }}</h1>
    <p class="lede">{{ post.summary }}</p>
    <component :is="body" v-if="body" />
    <p v-else class="soon">This post is not written yet.</p>
  </article>
</template>

<style scoped>
@import '../styles/breakpoints.css';
.article { max-width: 760px; margin: 0 auto; padding: 56px var(--page-pad) 96px; overflow-wrap: break-word; }
.back { font-size: 16px; }
h1 { font-size: clamp(34px, 5vw, 60px); margin: 16px 0; text-wrap: balance; }
.lede { color: var(--muted); font-size: 20px; }
.soon { border-top: 1px solid var(--rule); padding-top: 24px; }
.article :deep(h2) { font-size: clamp(24px, 3vw, 32px); margin: 48px 0 12px; }
.article :deep(img) { max-width: 100%; height: auto; border: 1px solid var(--rule); border-radius: var(--radius-pane); background: var(--white); }
.article :deep(em) { color: var(--muted); }
.article :deep(pre) { white-space: pre-wrap; overflow-wrap: anywhere; background: var(--panel); border: 1px solid var(--rule); border-radius: var(--radius-pane); padding: 16px; font-family: var(--font-article-code); font-size: 14px; }
.article :deep(code) { font-family: var(--font-article-code); font-size: 0.88em; }
.article :deep(table) { display: block; overflow-x: auto; border-collapse: collapse; font-size: 16px; }
.article :deep(th), .article :deep(td) { border-top: 1px solid var(--rule); padding: 8px 12px 8px 0; text-align: left; vertical-align: top; }
@media (--lt-900) { .article { padding-top: 32px; } }
</style>
