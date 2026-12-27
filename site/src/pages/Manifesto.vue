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
          <p>We kept watching agents change a file with no clue what else was using it. Then something broke somewhere we weren’t looking.</p>
        </section>
        <section class="man-st" data-mode="1" data-chaos="0">
          <h2 data-in="0">Jensen would rather leave a blank than make something up.</h2>
          <div>
            <p data-in="160">You’ll go check a blank. A line on a map, you just believe. So the lines come from your actual code, like an import. If it’s only a matching name, Jensen lists it separately.</p>
            <div data-play="ask" class="proof proof-ask"><AskPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="7" data-chaos="0">
          <h2 data-in="0">If Jensen doesn’t know, it’ll tell you.</h2>
          <div>
            <p data-in="160">We keep four kinds of thing apart.</p>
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
          <h2 data-in="0">You get the last word.</h2>
          <div>
            <p data-in="160">Agents are told to plan and then wait for you. The git guard keeps them off protected branches. You review the pull request and you merge it.</p>
            <div data-play="plan" class="proof proof-plan"><PlanPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="5" data-chaos="0">
          <h2 data-in="0">We’re not selling tokens.</h2>
          <div>
            <p data-in="160">Jensen runs on the assistant you already pay for. We don’t make a cent when it reads more, so we’d rather it read less.</p>
            <div data-play="cost" class="proof proof-cost"><InspectorPane compact /></div>
          </div>
        </section>
        <section class="man-st" data-mode="3" data-chaos="0">
          <h2 data-in="0">Your code’s none of our business.</h2>
          <div>
            <p data-in="160">No account, no telemetry, no crash reports. Setup shows you what Jensen talks to and what it sends.</p>
            <div data-play="guard" class="proof proof-guard"><TerminalPane /></div>
            <SiteButton to="/demo" class="man-try">Try it here</SiteButton>
          </div>
        </section>
      </div>
      <div class="man-side"><div class="man-panel" role="img" aria-label="3D disc that changes its surface with each statement"><ReliefShape ref="piece" :kind="0" :size="0.42" host-selector=".man-side" /></div></div>
    </div>
  </div>
</template>
