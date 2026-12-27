<script setup lang="ts">
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { nextTick, ref, watch } from 'vue'
import { rain } from '../../demo'
import { useIde } from './useIde'

const { s, exec } = useIde()

const log = ref<HTMLElement>()
watch(() => s.term, async () => {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
})

const sky = ref<HTMLCanvasElement>()
watch(sky, (canvas, _, onCleanup) => {
  if (canvas) onCleanup(rain(canvas))
}, { flush: 'post' })
</script>

<template>
  <div class="card tinted terminal" :data-term="!s.termOpen ? 'closed' : s.termBig ? 'big' : 'open'">
    <Button unstyled class="h term-head" :aria-expanded="s.termOpen" @click="s.termOpen = !s.termOpen">Terminal</Button>
    <div ref="log" class="scroll term-log">
      <div v-for="(l, i) in s.term" :key="i" :class="['term-line', l.k]">{{ l.t }}</div>
      <div class="prompt"><span aria-hidden="true">$</span><InputText v-model="s.cmd" unstyled class="term-input" aria-label="Terminal command" placeholder="help" autocapitalize="off" autocomplete="off" spellcheck="false" @keydown.enter="exec(s.cmd)" /></div>
    </div>
    <Button v-if="s.raining" unstyled class="rain" aria-label="Stop the rain" @click="s.raining = false"><canvas ref="sky" /></Button>
  </div>
</template>
