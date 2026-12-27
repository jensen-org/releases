<script setup lang="ts">
import '../../styles/app.css'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import Button from 'primevue/button'
import { onBeforeUnmount, onMounted, provide } from 'vue'
import { appCommands } from '../../lib/appBus'
import { BREAKPOINT } from '../../lib/breakpoints'
import type { AppChannel } from '../../types'
import InfraPane from '../panes/InfraPane.vue'
import InspectorPane from '../panes/InspectorPane.vue'
import PipelinePane from '../panes/PipelinePane.vue'
import AppSidebar from './AppSidebar.vue'
import CodePane from './CodePane.vue'
import GraphPane from './GraphPane.vue'
import HistoryPane from './HistoryPane.vue'
import SessionPane from './SessionPane.vue'
import { createIde, IDE } from './useIde'

const props = withDefaults(defineProps<{ channel?: AppChannel; height?: string }>(), { channel: 'main', height: '760px' })

const ide = createIde()
provide(IDE, ide)
const { s, root, narrow } = ide

const VIEWS = [['session', 'sessions', 'Session'], ['code', 'code', 'Code'], ['graph', null, 'Graph']] as const
function show(view: (typeof VIEWS)[number][0], page: (typeof VIEWS)[number][1]) {
  s.view = view
  if (page) s.page = page
}

useResizeObserver(root, () => { narrow.value = root.value!.clientWidth < BREAKPOINT.md })
useEventListener(root, ['pointerdown', 'keydown'], ide.takeOver, { capture: true })

let off: (() => void) | undefined
onMounted(() => { off = appCommands.on(({ channel, command }) => { if (channel === props.channel) ide.command(command) }) })
onBeforeUnmount(() => {
  off?.()
  ide.dispose()
})
</script>

<template>
  <div ref="root" class="ji" :style="{ height }" :data-view="s.view" :data-page="s.page" :data-wide="s.wide || null">
    <div class="shell">
      <AppSidebar />
      <SessionPane />
      <CodePane />
      <div class="right">
        <HistoryPane />
        <GraphPane />
      </div>
      <div class="extra pipes"><PipelinePane /></div>
      <div class="extra infra"><InfraPane /></div>
      <div class="extra cost ins"><InspectorPane /></div>
    </div>
    <div class="nav">
      <Button v-for="[view, page, label] in VIEWS" :key="view" unstyled :class="['navbtn', { sel: s.view === view }]" :aria-pressed="s.view === view" @click="show(view, page)">{{ label }}</Button>
    </div>
  </div>
</template>
