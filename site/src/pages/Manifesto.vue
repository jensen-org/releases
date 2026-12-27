<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useManifesto } from '@/components/motion/manifesto'
import AskPane from '@/components/panes/AskPane.vue'
import InspectorPane from '@/components/panes/InspectorPane.vue'
import PlanPane from '@/components/panes/PlanPane.vue'
import TerminalPane from '@/components/panes/TerminalPane.vue'
import SiteButton from '@/components/shell/SiteButton.vue'
import ReliefShape from '@/components/three/ReliefShape.vue'

const root = useTemplateRef<HTMLElement>('root')
const piece = useTemplateRef<InstanceType<typeof ReliefShape>>('piece')
const moving = useManifesto(root, () => piece.value?.handle)

const KINDS = [
  { name: 'Observed', text: 'Read from your source' },
  { name: 'Confirmed', text: 'An agent proposed it and you confirmed it' },
  { name: 'Inferred', text: 'Proposed by an agent, kept off the code map' },
  { name: 'Unknown', text: 'Jensen couldn’t resolve it, and says so' },
]
</script>

<template>
  <div ref="root" :class="['man', { 'is-moving': moving }]">
    <div class="man-acts g2">
      <div class="man-hold">
        <section class="man-st" data-mode="0" data-chaos="1">
          <h1>Never guess.</h1>
          <p>We kept watching agents edit files without knowing what leaned on them. Things broke somewhere else.</p>
        </section>
        <section class="man-st" data-mode="1" data-chaos="0">
          <h2 data-in="0">Jensen would sooner leave a gap than guess.</h2>
          <div>
            <p data-in="160">You check a blank spot. You trust a line. So our lines come from your source, and a mere name match is listed apart.</p>
            <div data-play="ask" class="proof proof-ask"><AskPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="7" data-chaos="0">
          <h2 data-in="0">When Jensen doesn’t know, it says so.</h2>
          <div>
            <p data-in="160">Four kinds of fact, kept apart.</p>
            <div data-play="kinds" class="kinds">
              <div v-for="kind in KINDS" :key="kind.name" class="krow">
                <span class="kname">{{ kind.name }}</span>
                <svg aria-hidden="true" width="88" height="20" viewBox="0 0 88 20" class="kmark">
                  <rect v-if="kind.name === 'Observed'" width="88" height="20" class="f-blue" />
                  <template v-else-if="kind.name === 'Confirmed'">
                    <rect width="66" height="20" class="f-green" />
                    <rect x="68" width="20" height="20" fill="none" stroke-width="2" class="s-green" />
                    <path d="M73 10l4 4 7-8" fill="none" stroke-width="2" class="s-green" />
                  </template>
                  <template v-else-if="kind.name === 'Inferred'">
                    <rect v-for="n in 8" :key="n" :x="((n - 1) * 11.4).toFixed(1)" width="6" height="20" />
                  </template>
                  <rect v-else x="1" y="1" width="86" height="18" fill="none" stroke-width="1.5" stroke-dasharray="3 4" class="s-ink" />
                </svg>
                <span class="ktext">{{ kind.text }}</span>
              </div>
            </div>
          </div>
        </section>
        <section class="man-st" data-mode="6" data-chaos="0">
          <h2 data-in="0">Jensen leaves you the last word.</h2>
          <div>
            <p data-in="160">Agents are told to plan and wait. The git guard keeps them off protected branches. You review the pull request and merge it.</p>
            <div data-play="plan" class="proof proof-plan"><PlanPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="5" data-chaos="0">
          <h2 data-in="0">Jensen sells no tokens.</h2>
          <div>
            <p data-in="160">Jensen runs the assistant you already pay for. It earns nothing when that assistant reads more, so it helps it read less.</p>
            <div data-play="cost" class="proof proof-cost"><InspectorPane compact /></div>
          </div>
        </section>
        <section class="man-st" data-mode="3" data-chaos="0">
          <h2 data-in="0">Jensen never sends us your code.</h2>
          <div>
            <p data-in="160">No account, no telemetry, no crash reports. Setup shows what Jensen contacts and what it sends.</p>
            <div data-play="guard" class="proof proof-guard"><TerminalPane /></div>
            <SiteButton to="/demo" class="man-try">Try it here</SiteButton>
          </div>
        </section>
      </div>
      <div class="man-side"><div class="man-panel" role="img" aria-label="3D disc that changes its surface with each statement"><ReliefShape ref="piece" :kind="0" :size="0.42" host-selector=".man-side" /></div></div>
    </div>
  </div>
</template>
