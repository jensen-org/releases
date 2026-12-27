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
          <p>We kept seeing the same thing. An agent edits a file with no picture of what depends on it, and something breaks in a place you weren’t watching.</p>
        </section>
        <section class="man-st" data-mode="1" data-chaos="0">
          <h2 data-in="0">We’d sooner leave a line off the map.</h2>
          <div>
            <p data-in="160">With no map you go and check the code, but a wrong map you tend to believe. So the lines on our code map come from your source, such as an import. A match on a name alone is listed separately.</p>
            <div data-play="ask" class="proof proof-ask"><AskPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="7" data-chaos="0">
          <h2 data-in="0">When we don’t know, we say so.</h2>
          <div>
            <p data-in="160">We try to keep four things apart.</p>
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
          <h2 data-in="0">Approving the plan is your job.</h2>
          <div>
            <p data-in="160">We tell agents to write a plan and wait for your yes. The git guard stops them from committing to a protected branch or deleting it. When the work is done, you review the pull request and merge it.</p>
            <div data-play="plan" class="proof proof-plan"><PlanPane /></div>
          </div>
        </section>
        <section class="man-st" data-mode="5" data-chaos="0">
          <h2 data-in="0">We do not sell tokens.</h2>
          <div>
            <p data-in="160">Jensen works with the assistant you picked, on the account you already pay for. We don’t earn anything when your agent reads more, so we’d like it to read only what it needs.</p>
            <div data-play="cost" class="proof proof-cost"><InspectorPane compact /></div>
          </div>
        </section>
        <section class="man-st" data-mode="3" data-chaos="0">
          <h2 data-in="0">We never get your code.</h2>
          <div>
            <p data-in="160">Jensen has no account, telemetry or crash reports. Setup shows you which hosts it contacts on its own, and what each request sends.</p>
            <div data-play="guard" class="proof proof-guard"><TerminalPane /></div>
            <SiteButton to="/demo" class="man-try">Try it here</SiteButton>
          </div>
        </section>
      </div>
      <div class="man-side"><div class="man-panel" role="img" aria-label="3D disc that changes its surface with each statement"><ReliefShape ref="piece" :kind="0" :size="0.42" host-selector=".man-side" /></div></div>
    </div>
  </div>
</template>
