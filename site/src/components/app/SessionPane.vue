<script setup lang="ts">
import { GripVertical, Square, SquareCheck } from '@lucide/vue'
import Button from 'primevue/button'
import { computed, nextTick, ref, watch } from 'vue'
import InspectView from './InspectView.vue'
import { useIde, type Tab } from './useIde'

const { s, steps, plan, hasPlan, changed, diffs, run, approve, land, reset, requestChange, openFile } = useIde()

const tabs = computed<[Tab, string][]>(() => [['chat', 'Chat'], ['plan', 'Plan'], ['diff', `Live diff${changed.value.length ? ` (${changed.value.length})` : ''}`], ['insp', 'Inspector']])

const banner = computed(() => {
  if (s.stage === 'review') return { text: 'Plan approval', main: 'Approve', go: approve, second: s.extra ? null : 'Request changes', secondGo: requestChange }
  if (s.stage === 'done') return { text: 'This session has its own branch.', main: 'Land', go: land, second: null }
  if (s.stage === 'landed') return { text: 'Branch landed', main: null, second: 'Run it again', secondGo: reset }
  return null
})

const scroller = ref<HTMLElement>()
watch(() => s.msgs, async () => {
  await nextTick()
  if (s.tab === 'chat' && scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight
})
</script>

<template>
  <div data-pane="1" class="card session-col">
    <div role="group" aria-label="Session views" class="tabs">
      <GripVertical aria-hidden="true" class="grip" :size="14" />
      <Button v-for="[key, label] in tabs" :key="key" unstyled :class="['h', 'tabbtn', 'quiet', { sel: s.tab === key }]" :aria-pressed="s.tab === key" @click="s.tab = key">{{ label }}</Button>
    </div>

    <div v-if="banner" class="in banner">
      <span class="banner-text">{{ banner.text }}</span>
      <Button v-if="banner.second" unstyled class="g" @click="banner.secondGo">{{ banner.second }}</Button>
      <Button v-if="banner.main" unstyled class="p ping" @click="banner.go">{{ banner.main }}</Button>
    </div>

    <div ref="scroller" class="scroll session-body">
      <div v-if="s.tab === 'chat'" class="chat">
        <div v-if="s.stage === 'idle'" class="intro">
          <span class="intro-title">Give the agent a task. You approve the plan.</span>
          <span class="intro-text">This is a browser replica of Jensen on a small demo repository. The agent’s run is scripted. The graph, editor and terminal respond to you.</span>
        </div>
        <template v-for="(m, index) in s.msgs" :key="index">
          <div v-if="m.me" class="in mine">{{ m.text }}</div>
          <div v-if="m.tool" class="in tool"><span>{{ m.tool }}</span><span class="tool-text">{{ m.text }}</span></div>
          <div v-if="m.say" class="in said">{{ m.text }}</div>
        </template>
        <div v-if="s.busyText" class="busy"><span class="spin" aria-hidden="true" />{{ s.busyText }}</div>
      </div>

      <div v-if="s.tab === 'plan'">
        <p v-if="!hasPlan" class="empty">No plan yet. Start the task in Chat and the agent will write one before it edits anything.</p>
        <div v-else class="plan">
          <div class="plan-head">
            <span :class="['state', 'plan-state', plan.k]">{{ plan.t }}</span>
            <span class="plan-title">Rate limit the public API without touching the routes</span>
            <span class="plan-branch">rate-limit-public-api</span>
          </div>
          <div><span class="plan-section">What I understood</span><span class="soft">One noisy client can starve everyone else. Add a token bucket in front of <span class="code-font">/v1</span>. Health checks stay outside it.</span></div>
          <div><span class="plan-section">Blast radius</span><span class="soft">{{ plan.blast }}</span></div>
          <div>
            <span class="plan-steps">Steps</span>
            <span class="plan-count">{{ plan.count }}</span>
            <div class="track"><div class="track-fill" :style="{ width: plan.pct }" /></div>
            <div class="steps">
              <div v-for="(step, i) in steps" :key="step.h" :class="['step', { done: i < s.done }]">
                <component :is="i < s.done ? SquareCheck : Square" aria-hidden="true" class="step-box" :size="16" :stroke-width="2.2" /><span>{{ step.t }}</span>
              </div>
            </div>
          </div>
          <div><span class="plan-section">Acceptance criteria</span><span class="criteria">make check</span></div>
        </div>
      </div>

      <div v-if="s.tab === 'diff'" class="diffs">
        <p v-if="!changed.length" class="empty">Nothing has changed. Edits appear here as the agent makes them.</p>
        <div v-for="d in diffs" :key="d.id" class="diff">
          <Button unstyled class="h diff-head" @click="openFile(d.id)"><span class="diff-path">{{ d.path }}</span><span class="diff-count">+{{ d.n }}</span></Button>
          <div class="diff-body"><div v-for="(l, i) in d.lines" :key="i" :class="['diff-line', { add: l.add }]">{{ l.t }}</div></div>
        </div>
      </div>

      <InspectView v-if="s.tab === 'insp'" />
    </div>

    <div v-if="s.stage === 'idle'" class="composer-wrap">
      <div class="composer">
        <span class="composer-text">Rate limit the public API</span>
        <span class="composer-mode">Plan mode</span>
        <Button unstyled class="p ping" @click="run">Start the agent</Button>
      </div>
    </div>
  </div>
</template>
