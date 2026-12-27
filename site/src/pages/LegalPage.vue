<template>
  <article class="legal"><RouterView /></article>
</template>

<style scoped>
.legal { max-width: 820px; margin: 0 auto; padding: 56px var(--page-pad) 96px; overflow-wrap: break-word; }
.legal :deep(h1) { font-size: clamp(34px, 5vw, 60px); margin: 0 0 24px; }
.legal :deep(h2) { font-size: 26px; margin: 40px 0 8px; }
.legal :deep(table) { display: block; overflow-x: auto; border-collapse: collapse; }
.legal :deep(:is(th, td)) { padding: 8px 12px; border: 1px solid var(--rule); text-align: left; vertical-align: top; min-width: 140px; }
.legal :deep(pre) { overflow-x: auto; white-space: pre-wrap; }
</style>
