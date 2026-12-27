<script setup lang="ts">
import Button from 'primevue/button'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps<{ to?: string; href?: string; variant?: 'primary' | 'secondary'; disabled?: boolean }>()
const link = computed(() => !props.disabled && (props.to ? { is: RouterLink, bind: { to: props.to } } : props.href ? { is: 'a', bind: { href: props.href } } : null))
const look = computed(() => ['p-button', props.variant === 'secondary' ? 'b0' : 'b1'])

function follow(event: PointerEvent) {
  const button = event.currentTarget as HTMLElement
  const box = button.getBoundingClientRect()
  const scale = button.offsetWidth / (box.width || 1)
  button.style.setProperty('--x', `${(event.clientX - box.left) * scale}px`)
  button.style.setProperty('--y', `${(event.clientY - box.top) * scale}px`)
}
</script>

<template>
  <component :is="link.is" v-if="link" v-bind="link.bind" :class="look" @pointerenter="follow" @pointerleave="follow">
    <slot />
  </component>
  <Button v-else :disabled="disabled" unstyled :class="look" @pointerenter="follow" @pointerleave="follow">
    <slot />
  </Button>
</template>
