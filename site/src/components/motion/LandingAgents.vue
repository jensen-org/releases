<script setup lang="ts">
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ref, useTemplateRef } from 'vue'
import AgentShape from '@/components/three/AgentShape.vue'
import { BREAKPOINT } from '@/lib/breakpoints'
import { clearStyles, riseWords, useMotion } from './motion'
import { flowZone } from './scroll'

const AGENTS = [
  { name: 'Claude Code', how: 'Hooks and context' },
  { name: 'Codex', how: 'Hooks and context' },
  { name: 'Gemini CLI', how: 'Hooks and context' },
  { name: 'OpenCode', how: 'Runs in Jensen over ACP' },
  { name: 'Hermes', how: 'Runs in Jensen over ACP' },
  { name: 'Antigravity', how: 'Runs in Jensen over ACP' },
]

const root = useTemplateRef<HTMLElement>('root')
const win = useTemplateRef<HTMLElement>('win')
const chosen = ref(-1)

function hover(i: number) {
  chosen.value = i
}

const moving = useMotion(root, () => {
  const section = root.value!
  const window_ = win.value!
  const zone = flowZone(section)
  const inset = window.innerWidth < BREAKPOINT.md ? 'inset(24% 14% 24% 14% round 28px)' : 'inset(20% 31% 20% 31% round 32px)'
  const title = riseWords(section.querySelector('h2')!)
  const rows = [...section.querySelectorAll<HTMLElement>('.agent')]
  rows.forEach((row) => (row.dataset.rule = 'off'))
  const timeline = gsap
    .timeline({ paused: true })
    .fromTo(window_, { clipPath: inset }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1, ease: 'power3.inOut' }, 0)
    .fromTo(title, { yPercent: 118 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 }, 0.55)
    .fromTo(section.querySelector('.agents-intro'), { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out' }, 0.85)
    .fromTo(section.querySelector('.agents-piece'), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'back.out(1.4)' }, 1.5)
  rows.forEach((row, i) => {
    const at = 1.05 + i * 0.14
    timeline.fromTo(row.children, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, at)
    timeline.set(row, { attr: { 'data-rule': 'on' } }, at + 0.4)
  })
  ScrollTrigger.create({
    trigger: section,
    start: 'top 45%',
    onEnter: () => void timeline.timeScale(1).play(),
    onLeaveBack: () => void timeline.timeScale(2.5).reverse(),
  })
  return () => {
    zone.remove()
    chosen.value = -1
    clearStyles(window_)
    rows.forEach((row) => delete row.dataset.rule)
  }
})
</script>

<template>
  <section ref="root" :class="['agents', { 'is-moving': moving }]">
    <div ref="win" class="agents-win">
      <div class="agents-piece"><AgentShape :index="Math.max(0, chosen)" /></div>
      <div class="agents-grid g2">
        <div>
          <h2>Use the coding agent you already have.</h2>
          <p class="agents-intro">Your agent brings its own model and account. GitHub, GitLab and Jira connect with your own token or CLI login.</p>
          <ul :class="['agents-list', { picking: chosen >= 0 }]">
            <li v-for="(agent, i) in AGENTS" :key="agent.name" class="agent" :data-on="chosen === i ? 1 : 0" tabindex="0" @pointerenter="hover(i)" @focus="hover(i)" @click="hover(i)">
              <span class="agent-name">{{ agent.name }}</span>
              <span class="agent-how">{{ agent.how }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
