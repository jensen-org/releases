import { useMediaQuery, useWindowSize, watchDebounced } from '@vueuse/core'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { BREAKPOINT } from '@/lib/breakpoints'
import { MOVING } from './media'

if (!import.meta.env.SSR) {
  gsap.registerPlugin(ScrollTrigger, SplitText)
  gsap.config({ nullTargetWarn: false })
  ScrollTrigger.config({ ignoreMobileResize: true })
}

export const HEADER = 60
export const useMoving = () => useMediaQuery(MOVING)

export const clamp = gsap.utils.clamp
export const unit = (x: number) => clamp(0, 1, x)
export const smooth = (a: number, b: number, x: number) => {
  const t = unit((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, k: number) => a + (b - a) * k

export const docTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY
export const viewHeight = () => Math.max(1, window.innerHeight - HEADER)

export const clearStyles = (...elements: (Element | null | undefined)[]) => elements.forEach((el) => el?.removeAttribute('style'))

export function useMotion(root: Ref<HTMLElement | null>, build: () => void | (() => void)) {
  const moving = useMoving()
  const { width, height } = useWindowSize()
  let context: gsap.Context | undefined
  let size = [0, 0]

  const stop = () => {
    context?.revert()
    context = undefined
  }
  const start = () => {
    stop()
    size = [window.innerWidth, window.innerHeight]
    if (!moving.value || !root.value) return
    context = gsap.context(build, root.value)
    ScrollTrigger.refresh()
  }

  onMounted(() => {
    watch([moving, root], start, { immediate: true, flush: 'post' })
    watchDebounced(
      [width, height],
      () => {
        const [w, h] = [window.innerWidth, window.innerHeight]
        if (w !== size[0] || (h !== size[1] && (w >= BREAKPOINT.md || Math.abs(h - (size[1] ?? 0)) >= 130))) start()
      },
      { debounce: 150 },
    )
    void document.fonts.ready.then(() => context && ScrollTrigger.refresh())
  })
  onBeforeUnmount(stop)
  return moving
}

export function useTick(tick: (now: number, dt: number) => void) {
  const run = (_time: number, delta: number) => tick(performance.now(), Math.min(0.05, delta / 1000))
  gsap.ticker.add(run)
  return () => gsap.ticker.remove(run)
}

export function riseWords(el: Element) {
  return SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'rise', aria: 'none' }).words
}

export function entrances(root: Element, skip?: (el: Element) => boolean) {
  root.querySelectorAll<HTMLElement>('[data-in]').forEach((el) => {
    if (skip?.(el)) return
    const delay = Number(el.dataset.in || 0) / 1000
    const tween = /^H[1-3]$/.test(el.tagName)
      ? gsap.from(riseWords(el), { yPercent: 118, duration: 1.35, ease: 'expo.out', stagger: 0.055, delay, paused: true })
      : gsap.from(el, { y: 36, autoAlpha: 0, duration: 1.3, ease: 'expo.out', delay, paused: true })
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => tween.play() })
  })
}
