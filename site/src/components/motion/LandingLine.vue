<script setup lang="ts">
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useTemplateRef } from 'vue'
import AskPane from '@/components/panes/AskPane.vue'
import DiffPane from '@/components/panes/DiffPane.vue'
import InfraPane from '@/components/panes/InfraPane.vue'
import InspectorPane from '@/components/panes/InspectorPane.vue'
import PipelinePane from '@/components/panes/PipelinePane.vue'
import PlanPane from '@/components/panes/PlanPane.vue'
import TerminalPane from '@/components/panes/TerminalPane.vue'
import { clamp, docTop, entrances, HEADER, useMotion, viewHeight } from './motion'
import { addZone } from './scroll'

const STOPS = [
  { title: 'Map', text: 'Ask which files a change reaches. Jensen reads the answer from your imports.', pane: AskPane },
  { title: 'Plan', text: 'The agent writes the plan. You approve it, or send it back.', pane: PlanPane },
  { title: 'Build', text: 'Each plan gets its own branch and worktree, so agents can work side by side.', pane: DiffPane },
  { title: 'Guard', text: 'A git guard blocks commits with secrets and pushes that drop commits.', pane: TerminalPane },
  { title: 'Check', text: 'Watch CI runs from the repositories you follow in one pane.', pane: PipelinePane },
  { title: 'Provision', text: 'See your Terraform as a map, and review a plan before you apply it.', pane: InfraPane },
  { title: 'Measure', text: 'See each session’s estimated cost and where its time went.', pane: InspectorPane },
]

const root = useTemplateRef<HTMLElement>('root')
const pin = useTemplateRef<HTMLElement>('pin')
const track = useTemplateRef<HTMLElement>('track')

useMotion(root, () => {
  const section = root.value!
  const el = track.value!
  entrances(section)
  const span = () => Math.max(0, el.scrollWidth - pin.value!.clientWidth)
  const scrub = { trigger: section, start: `top ${HEADER}px`, end: () => `+=${section.offsetHeight - viewHeight()}`, scrub: true, invalidateOnRefresh: true }
  const run = gsap.to(el, { x: () => -span(), ease: 'none', scrollTrigger: { ...scrub } })
  gsap.fromTo(el.querySelector('.line-rail i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { ...scrub } })
  const stops = [...el.querySelectorAll<HTMLElement>('.line-stop')]
  const zone = addZone({
    root: section,
    count: stops.length,
    sideways: true,
    at: (i) => {
      const along = span() ? clamp(0, 1, (stops[i]!.offsetLeft - stops[0]!.offsetLeft) / span()) : 0
      return Math.round(docTop(section) - HEADER + along * (section.offsetHeight - viewHeight()))
    },
  })
  stops.forEach((stop, i) => {
    if (!i) return
    const trigger = { containerAnimation: run, trigger: stop, start: 'left 96%', end: 'left 42%', scrub: true }
    gsap.fromTo(stop.querySelector('.line-pane'), { yPercent: 9, scale: 0.94, rotate: 1.4, autoAlpha: 0.25 }, { yPercent: 0, scale: 1, rotate: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { ...trigger } })
    gsap.fromTo(stop.querySelectorAll('.line-word'), { x: 90, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.out', stagger: 0.12, scrollTrigger: { ...trigger, end: 'left 50%' } })
    ScrollTrigger.create({ containerAnimation: run, trigger: stop, start: 'left 55%', onEnter: () => (stop.dataset.on = '1'), onLeaveBack: () => (stop.dataset.on = '0') })
  })
  return zone.remove
})
</script>

<template>
  <section ref="root" class="line">
    <div ref="pin" class="line-pin">
      <div class="line-head g2 wrap">
        <h2 data-in="0">From a task to a merged branch.</h2>
        <p data-in="160">The steps are the same whether you or an agent writes the code, and you can step in at any of them.</p>
      </div>
      <div class="line-window">
        <div ref="track" class="line-track">
          <div class="line-rail" aria-hidden="true"><i></i></div>
          <div v-for="(stop, i) in STOPS" :key="stop.title" class="line-stop" :data-on="i ? 0 : 1">
            <span class="line-knot" aria-hidden="true"></span>
            <div class="line-title">
              <h3 class="line-word">{{ stop.title }}</h3>
              <p class="line-word">{{ stop.text }}</p>
            </div>
            <div class="line-pane"><component :is="stop.pane" /></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
