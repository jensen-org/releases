<script setup lang="ts">
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'
import { useIde } from './useIde'
import AppTerminal from './AppTerminal.vue'

const { s, repo, active, inBranch, openFile, closeFile, edit } = useIde()
</script>

<template>
  <div class="code-col">
    <div class="card editor">
      <div class="file-tabs">
        <span v-for="id in s.open" :key="id" :class="['file-tab', { sel: id === s.active }]">
          <Button unstyled class="file-open" :aria-current="id === s.active || undefined" @click="openFile(id)">{{ repo.files[id]!.name }}</Button>
          <Button unstyled class="file-close" :aria-label="`Close ${repo.files[id]!.name}`" @click="closeFile(id)">×</Button>
        </span>
      </div>
      <div class="crumb">{{ active?.path.split('/').join(' › ') }}</div>
      <div class="scroll source">
        <div class="source-grid">
          <div aria-hidden="true" class="gutter"><div v-for="l in active?.lines" :key="l.n" class="row20">{{ l.n }}</div></div>
          <div aria-hidden="true" :class="['change-bar', { on: active && s.edited[active.id] }]" />
          <div class="source-text" :style="{ width: active?.width }">
            <div aria-hidden="true"><div v-for="l in active?.lines" :key="l.n" class="row20 pre"><span v-for="(k, i) in l.toks" :key="i" :class="k.k && `tk-${k.k}`">{{ k.t }}</span></div></div>
            <Textarea v-if="active" unstyled class="source-input" aria-label="Code editor" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" :model-value="active.code" @update:model-value="edit" />
          </div>
        </div>
      </div>
      <div class="status-bar"><span>{{ inBranch ? 'rate-limit-public-api' : 'develop' }}</span><span>{{ active?.imports }}</span><span class="push">typescript</span></div>
    </div>
    <AppTerminal />
  </div>
</template>
