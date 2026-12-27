<script setup lang="ts">
import { Bell, CodeXml, PanelLeftClose, SquareTerminal } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { computed } from 'vue'
import { useIde } from './useIde'

const { s, repo, steps, status, hasPlan, inBranch, reset, choose, openFile } = useIde()

function goCode() {
  s.page = 'code'
  if (s.active !== null) choose(s.active, 'impact')
}

const tree = computed(() => {
  const q = s.filter.trim().toLowerCase()
  return repo.value.regions
    .map((r) => ({
      key: r.key,
      path: r.path,
      files: q || s.openRegion[r.key]
        ? r.ids.map((i) => repo.value.files[i]!).filter((f) => !f.hidden && (!q || f.path.toLowerCase().includes(q))).map((f) => ({ id: f.id, rel: f.rel }))
        : [],
    }))
    .filter((r) => !q || r.files.length)
})
</script>

<template>
  <div class="side-col">
    <div aria-hidden="true" class="chrome"><span class="light" /><span class="light" /><span class="light" /><Bell class="push" :size="16" /><PanelLeftClose :size="16" /></div>
    <div class="project">
      <span aria-hidden="true" class="avatar">A</span>
      <span class="min0"><span class="project-name">atlas</span><span class="project-path">~/demo/atlas</span></span>
    </div>
    <div data-pane="1" class="card tinted">
      <div class="switch">
        <Button unstyled aria-label="Sessions" :aria-pressed="s.page !== 'code'" :class="['h', 'switchbtn', { sel: s.page !== 'code' }]" @click="s.page = 'sessions'"><SquareTerminal aria-hidden="true" :size="16" /></Button>
        <Button unstyled aria-label="Code" :aria-pressed="s.page === 'code'" :class="['h', 'switchbtn', { sel: s.page === 'code' }]" @click="goCode"><CodeXml aria-hidden="true" :size="17" /></Button>
      </div>
      <template v-if="s.page !== 'code'">
        <div class="scroll sessions">
          <div class="session">
            <span :class="['state', status.k]">{{ status.t }}</span>
            <span class="session-title">Rate limit the public API</span>
            <span v-if="inBranch" class="in tagline">rate-limit-public-api</span>
            <span v-if="inBranch" class="in tagline">Worktree</span>
            <span class="session-steps">{{ hasPlan ? `${s.done}/${steps.length} steps` : 'No plan yet' }}</span>
          </div>
        </div>
        <div class="foot-row"><Button unstyled class="p wide-btn" @click="reset">New session</Button></div>
      </template>
      <template v-else>
        <div class="filter"><InputText v-model="s.filter" unstyled aria-label="Filter files" placeholder="Filter files" class="field" /></div>
        <div class="scroll tree">
          <template v-for="r in tree" :key="r.key">
            <Button unstyled class="h region" :aria-expanded="r.files.length > 0" @click="s.openRegion[r.key] = !s.openRegion[r.key]"><span aria-hidden="true" :class="['swatch', `r-${r.key}`]" />{{ r.path }}</Button>
            <Button v-for="f in r.files" :key="f.id" unstyled :class="['h', 'file', { sel: f.id === s.active }]" @click="openFile(f.id)">{{ f.rel }}</Button>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>
