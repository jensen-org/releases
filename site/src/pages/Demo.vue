<script setup lang="ts">
import LiveApp from '@/components/app/LiveApp.vue'
import { useMounted } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { SCREENS, useDeck } from '@/components/motion/deck'
import HoldBar from '@/components/motion/HoldBar.vue'
import { useMoving } from '@/components/motion/motion'
import AskPane from '@/components/panes/AskPane.vue'
import DiffPane from '@/components/panes/DiffPane.vue'
import InfraPane from '@/components/panes/InfraPane.vue'
import InspectorPane from '@/components/panes/InspectorPane.vue'
import PipelinePane from '@/components/panes/PipelinePane.vue'

const panes = [undefined, AskPane, DiffPane, PipelinePane, InfraPane, InspectorPane]

const root = useTemplateRef<HTMLElement>('root')
const mounted = useMounted()
const media = useMoving()
const moving = computed(() => mounted.value && media.value)
const { shown, skip } = useDeck(root)

const next = (screen: number) => {
  const i = shown[screen]!
  return `Next: ${SCREENS[Math.min(i + 1, SCREENS.length - 1)]!.title}`
}
</script>

<template>
  <div>
    <section v-if="moving" ref="root" class="deck">
      <div class="deck-in">
        <div v-for="screen in [0, 1]" :key="screen" :class="['screen', { dkc: screen === 0 }]">
          <div v-for="i in [screen, screen + 2, screen + 4]" v-show="shown[screen] === i" :key="i" class="dhead">
            <component :is="i ? 'h2' : 'h1'">{{ SCREENS[i]!.title }}</component>
            <p>{{ SCREENS[i]!.text }}</p>
          </div>
          <div class="deck-app"><LiveApp :channel="screen ? 'b' : 'a'" height="var(--dapp, 100%)" /></div>
          <HoldBar class="deck-hold" :class="{ done: shown[screen] === SCREENS.length - 1 }" :label="next(screen)" @next="skip" />
          <div class="veil" aria-hidden="true"></div>
        </div>
      </div>
    </section>
    <div v-else class="stacked">
      <section v-for="(entry, i) in SCREENS" :key="entry.title" class="stacked-part sect">
        <div class="dhead">
          <component :is="i ? 'h2' : 'h1'">{{ entry.title }}</component>
          <p>{{ entry.text }}</p>
        </div>
        <div class="stacked-visual">
          <component :is="panes[i]" v-if="panes[i]" />
          <LiveApp v-else channel="main" height="min(760px, 80svh)" />
        </div>
      </section>
    </div>
  </div>
</template>
