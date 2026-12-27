import { useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import { gsap } from 'gsap'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { SplitText } from 'gsap/SplitText'
import { onBeforeUnmount } from 'vue'

const MIX = '{}[]()<>/=+*#_;:01379xvknzmwJLETFHNMW'

if (!import.meta.env.SSR) gsap.registerPlugin(ScrambleTextPlugin, SplitText)

interface Letter { el: Element; glyph: string; x: number; y: number; hot: number }
interface Scrambled { split: SplitText; letters: Letter[]; em: number; idle?: gsap.core.Tween }

function measure(heading: HTMLElement) {
  const origin = heading.getBoundingClientRect()
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const boxes: DOMRect[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? ''
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text.charAt(i))) continue
      const range = document.createRange()
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      boxes.push(range.getBoundingClientRect())
    }
  }
  return { origin, boxes }
}

export function useTitleScramble() {
  const reduced = usePreferredReducedMotion()
  const active = new Map<HTMLElement, Scrambled>()

  const restore = (heading: HTMLElement) => {
    const state = active.get(heading)
    if (!state) return
    state.idle?.kill()
    gsap.killTweensOf(state.letters.map((l) => l.el))
    state.split.revert()
    active.delete(heading)
  }

  const prepare = (heading: HTMLElement) => {
    const { origin, boxes } = measure(heading)
    const scale = heading.offsetWidth / (origin.width || 1) || 1
    const split = SplitText.create(heading, { type: 'words,chars', charsClass: 'glyph', aria: 'none' })
    const letters = split.chars.map((el, i) => {
      const box = boxes[i]!
      ;(el as HTMLElement).style.width = `${(box.width * scale).toFixed(3)}px`
      return { el, glyph: el.textContent ?? '', x: (box.left + box.right) / 2 - origin.left, y: (box.top + box.bottom) / 2 - origin.top, hot: 0 }
    })
    const state: Scrambled = { split, letters, em: parseFloat(getComputedStyle(heading).fontSize) / scale }
    active.set(heading, state)
    return state
  }

  useEventListener(
    () => (typeof document === 'undefined' ? null : document),
    'pointermove',
    (event: PointerEvent) => {
      if (reduced.value === 'reduce' || event.pointerType === 'touch') return
      const heading = (event.target as Element).closest?.<HTMLElement>('h1, h2')
      if (!heading) return
      const state = active.get(heading) ?? prepare(heading)
      const box = heading.getBoundingClientRect()
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      let longest = 0
      state.letters.forEach((letter) => {
        const q = Math.hypot((letter.x - x) / 1.25, letter.y - y) / state.em
        if (q >= 0.95) return
        const seconds = (420 - q * 260) / 1000
        longest = Math.max(longest, seconds)
        if (performance.now() + seconds * 1000 <= letter.hot) return
        letter.hot = performance.now() + seconds * 1000
        gsap.to(letter.el, { duration: seconds, ease: 'none', overwrite: true, scrambleText: { text: letter.glyph, chars: MIX, revealDelay: seconds * 0.9, speed: 1.4 } })
      })
      if (!longest && state.idle) return
      const wait = Math.max(0.05, ...state.letters.map((l) => (l.hot - performance.now()) / 1000 + 0.05))
      state.idle?.kill()
      state.idle = gsap.delayedCall(wait, restore, [heading])
    },
  )
  onBeforeUnmount(() => [...active.keys()].forEach(restore))
}
