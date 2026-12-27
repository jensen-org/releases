<script setup lang="ts">
import { useTemplateRef } from 'vue'
import editorMarkup from './editor.html?raw'
import { FACTS, useStatement } from './statement'

const root = useTemplateRef<HTMLElement>('root')
const inner = useTemplateRef<HTMLElement>('inner')
const column = useTemplateRef<HTMLElement>('column')
const editor = useTemplateRef<HTMLElement>('editor')
const tally = useTemplateRef<HTMLElement>('tally')
const liquid = useTemplateRef<SVGFilterElement>('liquid')

useStatement({ root, inner, column, editor, tally, liquid })
</script>

<template>
  <section ref="root" class="say">
    <div ref="inner" class="say-in">
      <div ref="editor" class="edr" aria-hidden="true" v-html="editorMarkup"></div>
      <div ref="column" class="say-col">
        <p>Agents write code faster than we can keep track of it.</p>
        <p>Before, we grepped around and hoped we’d found everything.</p>
        <p>With Jensen you ask what a change reaches, and read the plan first.</p>
      </div>
      <svg class="liquid-defs" aria-hidden="true" width="0" height="0">
        <filter id="say-liquid" ref="liquid" x="-4%" y="-8%" width="108%" height="116%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.009" numOctaves="1" seed="4" result="noise" />
          <feOffset in="noise" dx="0" dy="0" result="drift" />
          <feDisplacementMap in="SourceGraphic" in2="drift" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref="tally" class="tally" data-at="0">
        <div class="tally-live" aria-hidden="true">
          <div class="tally-row"><strong data-n>{{ FACTS[0]!.value.toLocaleString('en-US') }}</strong><span data-l>{{ FACTS[0]!.label }}</span></div>
          <div class="tally-gauge"><i data-g></i></div>
        </div>
        <ul class="tally-facts">
          <li v-for="fact in FACTS" :key="fact.label"><strong>{{ fact.value.toLocaleString('en-US') }}</strong> {{ fact.label }}</li>
        </ul>
        <small>Example, at 1,000 tokens a file and a 200,000 token window.</small>
      </div>
    </div>
  </section>
</template>
