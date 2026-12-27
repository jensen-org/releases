<script setup lang="ts">
import { GripVertical } from '@lucide/vue'
import Button from 'primevue/button'
import { computed } from 'vue'
import { BASE_COMMITS, useIde } from './useIde'

const { s, steps, status } = useIde()

const commits = computed(() => {
  const made = steps.value.slice(0, s.done).reverse()
  const landed = s.stage === 'landed'
  const mine = made.map((c, i) => ({
    t: c.commit, h: c.h, x: landed ? 12 : 28, tone: i ? 'node draft-node' : 'node fresh-node',
    main: landed ? (i ? 'M12 0V30' : 'M12 15V30') : 'M12 0V30',
    side: landed ? '' : i ? 'M28 0V30' : 'M28 15V30',
    chip: i ? null : landed ? 'develop' : 'task branch',
  }))
  const base = BASE_COMMITS.map(([t, h], i) => ({
    t, h, x: 12, tone: 'node',
    main: i || mine.length ? 'M12 0V30' : 'M12 15V30',
    side: !i && made.length && !landed ? 'M28 0C28 10 12 5 12 15' : '',
    chip: !i && !landed ? 'develop' : null,
  }))
  return [...mine, ...base]
})

const over = computed(() => s.stage === 'landed'
  ? { t: `${steps.value.length} ahead`, ahead: true, work: 'You are all caught up' }
  : { t: 'Up to date', ahead: false, work: 'Rate limit the public API' })
</script>

<template>
  <div data-pane="1" class="card history">
    <div role="group" aria-label="Project panes" class="tabs">
      <GripVertical aria-hidden="true" class="grip" :size="14" />
      <Button unstyled :class="['h', 'tabbtn', { sel: s.hist === 'hist' }]" :aria-pressed="s.hist === 'hist'" @click="s.hist = 'hist'">Commit history</Button>
      <Button unstyled :class="['h', 'tabbtn', { sel: s.hist === 'over' }]" :aria-pressed="s.hist === 'over'" @click="s.hist = 'over'">Overview</Button>
    </div>
    <div class="scroll history-body" tabindex="0" role="region" aria-label="Commit history">
      <template v-if="s.hist === 'hist'">
        <div v-for="c in commits" :key="c.h" class="commit">
          <svg aria-hidden="true" width="40" height="30" viewBox="0 0 40 30" fill="none" stroke-width="2" class="lane">
            <path :d="c.main" class="lane-main" /><path :d="c.side" class="lane-side" />
            <circle :cx="c.x" cy="15" r="7.5" :class="c.tone" fill-opacity="0.28" /><circle :cx="c.x" cy="15" r="4.2" :class="c.tone" />
          </svg>
          <span class="commit-title">{{ c.t }}</span>
          <span v-if="c.chip" class="branch-chip">{{ c.chip }}</span>
          <span class="hash">{{ c.h }}</span>
        </div>
      </template>
      <div v-else class="overview">
        <div class="box over-head"><span class="develop">develop</span><span :class="['ahead', { on: over.ahead }]">{{ over.t }}</span></div>
        <span class="over-label">ACTIVE WORK</span>
        <div class="box over-work"><span class="grow">{{ over.work }}</span><span :class="['state', 'bare', status.k]">{{ status.t }}</span></div>
      </div>
    </div>
  </div>
</template>
