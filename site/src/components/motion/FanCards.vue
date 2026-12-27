<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { gsap } from 'gsap'
import { BREAKPOINT } from '@/lib/breakpoints'
import { clamp, clearStyles, docTop, HEADER, smooth, useMotion, useTick, viewHeight } from './motion'
import { addZone, scrollToY } from './scroll'

interface Card { key: string; title: string; dark?: boolean }
const props = defineProps<{ items: Card[] }>()
const emit = defineEmits<{ turn: [open: number[], position: number] }>()
defineSlots<{ head?: () => unknown; body: (props: { item: Card; index: number }) => unknown }>()

const STEP = 0.85
const root = ref<HTMLElement | null>(null)
const box = ref<HTMLElement | null>(null)
const current = ref(0)
const id = useId()
const count = computed(() => props.items.length)

const leaves = () => [...(box.value?.children ?? [])] as HTMLElement[]
const go = (i: number) => scrollToY(docTop(root.value!) - HEADER + i * STEP * viewHeight() + 2, true)

const moving = useMotion(root, () => {
  const ease = gsap.parseEase('power3.inOut')
  let size = ''
  let spine = 0
  let body = 0
  let tall = false
  let drawn = -1

  const measure = () => {
    const el = box.value!
    const key = `${el.clientWidth}x${el.clientHeight}`
    if (key === size) return
    size = key
    drawn = -1
    tall = window.innerWidth < BREAKPOINT.fan
    const length = tall ? el.clientHeight : el.clientWidth
    spine = tall ? clamp(30, 46, (length * 0.3) / count.value) : Math.round(Math.min(104, Math.max(56, window.innerWidth * 0.06), (length * 0.46) / count.value))
    body = length - spine * count.value
    el.style.setProperty('--spine', `${spine}px`)
    el.style.setProperty('--body', `${body}px`)
    el.dataset.tall = tall ? '1' : '0'
  }

  const zone = addZone({ root: root.value!, count: count.value, at: (i) => Math.round(docTop(root.value!) - HEADER + i * STEP * viewHeight()) })

  const stop = useTick(() => {
    const top = root.value!.getBoundingClientRect().top
    if (top > window.innerHeight * 1.3 || top + root.value!.offsetHeight < -window.innerHeight * 0.3) return
    measure()
    const u = (HEADER - top) / viewHeight() / STEP
    const k = clamp(0, Math.max(0, count.value - 2), Math.floor(u))
    const p = count.value < 2 ? 0 : k + ease(clamp(0, 1, (clamp(0, 1, u - k) - 0.2) / 0.75))
    if (p === drawn) return
    drawn = p
    let offset = 0
    const open = leaves().map((leaf, i) => {
      const weight = clamp(0, 1, 1 - Math.abs(p - i))
      leaf.style.transform = tall ? `translate3d(0,${offset.toFixed(2)}px,0)` : `translate3d(${offset.toFixed(2)}px,0,0)`
      const content = leaf.lastElementChild as HTMLElement
      content.style.visibility = weight > 0.002 ? 'visible' : 'hidden'
      content.style.opacity = smooth(0.15, 0.9, weight).toFixed(3)
      offset += spine + body * weight
      return weight
    })
    current.value = Math.round(p)
    emit('turn', open, p)
  })

  return () => {
    stop()
    zone.remove()
    clearStyles(box.value, ...leaves(), ...leaves().map((leaf) => leaf.lastElementChild))
    delete box.value?.dataset.tall
  }
})
</script>

<template>
  <div ref="root" :class="['fan', { 'is-moving': moving }]" :style="{ '--n': count }">
    <div class="fan-pin">
      <slot name="head" />
      <div ref="box" class="fan-box">
        <div v-for="(item, index) in items" :key="item.key" :class="['fan-leaf', { dk: item.dark }]" :data-open="current === index ? 1 : 0">
          <component
            :is="moving ? 'button' : 'div'"
            :type="moving ? 'button' : undefined"
            class="fan-spine"
            :aria-expanded="moving ? current === index : undefined"
            :aria-controls="moving ? `${id}-${index}` : undefined"
            @click="moving && go(index)"
          ><span>{{ item.title }}</span></component>
          <div :id="`${id}-${index}`" class="fan-body"><slot name="body" :item="item" :index="index" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
