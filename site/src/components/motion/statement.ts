import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import type { Ref } from 'vue'
import { BREAKPOINT } from '@/lib/breakpoints'
import { clearStyles, docTop, HEADER, smooth, useMotion, useTick, viewHeight } from './motion'
import { liquidFilter } from './liquid'
import { addZone, step } from './scroll'

export const FACTS = [
  { value: 12480, share: 1, label: 'files in our example repository' },
  { value: 200, share: 200 / 12480, label: 'fit in an agent’s window at once' },
  { value: 1, share: 1, label: 'map of which file imports which' },
]

const REVEAL = 0.45

export interface StatementRefs {
  root: Ref<HTMLElement | null>
  inner: Ref<HTMLElement | null>
  column: Ref<HTMLElement | null>
  editor: Ref<HTMLElement | null>
  tally: Ref<HTMLElement | null>
  liquid: Ref<SVGFilterElement | null>
}

export function useStatement(refs: StatementRefs) {
  useMotion(refs.root, () => {
    const root = refs.root.value!
    const inner = refs.inner.value!
    const column = refs.column.value!
    const editor = refs.editor.value!
    const tally = refs.tally.value!
    const lines = [...column.querySelectorAll<HTMLElement>('p')]
    const words = lines.map((line) => SplitText.create(line, { type: 'words', mask: 'words', wordsClass: 'rise', aria: 'none' }).words)
    words.forEach((w) => gsap.set(w, { yPercent: 118 }))
    const num = tally.querySelector<HTMLElement>('[data-n]')!
    const gauge = tally.querySelector<HTMLElement>('[data-g]')!
    const label = tally.querySelector<HTMLElement>('[data-l]')!
    const counter = { value: FACTS[0]!.value, share: 1 }
    const near = [0, 0]
    const far = [0, 0]
    let index = -1
    let counted = -1
    let see = 0
    let foot = 150
    let boxes: { l: number; r: number; t: number; b: number }[] = []
    let pointer: [number, number] | null = null

    const zone = {
      root,
      count: lines.length,
      gap: 0.42,
      at: (i: number) => Math.round(docTop(root) - HEADER + i * 0.42 * viewHeight()),
    }
    const added = addZone(zone)

    const plot = () => {
      foot = tally.offsetHeight + 2 * (parseFloat(getComputedStyle(tally).bottom) || 24)
      editor.style.setProperty('--foot', `${foot}px`)
      boxes = lines.map((line) => {
        const marks = [...line.querySelectorAll<HTMLElement>('.rise-mask')]
        return {
          l: Math.min(...marks.map((m) => m.offsetLeft)),
          r: Math.max(...marks.map((m) => m.offsetLeft + m.offsetWidth)),
          t: line.offsetTop,
          b: line.offsetTop + line.offsetHeight,
        }
      })
    }

    const put = () => {
      num.textContent = Math.round(counter.value).toLocaleString('en-US')
      gauge.style.transform = `scaleX(${Math.max(0.014, counter.share).toFixed(4)})`
    }
    const countTo = (i: number) => {
      const fact = FACTS[Math.max(0, i)]!
      const first = counted < 0
      counted = i
      tally.dataset.at = String(Math.max(0, i))
      label.textContent = fact.label
      if (i < 0) {
        gsap.killTweensOf(counter)
        Object.assign(counter, { value: 1, share: 0 })
        return put()
      }
      if (first) Object.assign(counter, { value: 1, share: 0 })
      gsap.to(counter, { value: fact.value, share: fact.share, duration: first ? 2.2 : 1.5, ease: first ? 'power2.inOut' : 'power3.inOut', overwrite: true, onUpdate: put, onComplete: put })
    }

    const speak = (force = false) => {
      const i = window.scrollY < zone.at(0) - viewHeight() * 0.35 ? -1 : step(zone)
      if (i === index && !force) return
      const was = index
      index = i
      const last = i === lines.length - 1
      if (force) plot()
      const h = inner.clientHeight - foot
      const y = i < 0 ? h * 0.5 : last ? (h - column.offsetHeight) / 2 : h / 2 - lines[i]!.offsetTop - lines[i]!.offsetHeight / 2
      countTo(i)
      gsap.to(column, { y, duration: was < 0 ? 0.01 : 1.05, ease: 'power3.inOut', overwrite: true })
      lines.forEach((line, n) => {
        gsap.to(line, { opacity: n === i || last ? 1 : 0.16, duration: 0.7, overwrite: true })
        const w = words[n]!
        if (n <= i && n > was) {
          gsap.fromTo(w, { yPercent: 118 }, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: Math.min(0.05, 0.6 / w.length), delay: was < 0 ? 0 : 0.35, overwrite: true })
        } else if (n > i) gsap.to(w, { yPercent: 118, duration: was < 0 && force ? 0 : 0.45, ease: 'power2.in', overwrite: true })
      })
    }

    const glide = (now: number, dt: number) => {
      const top = root.getBoundingClientRect().top
      if (top > window.innerHeight || top + root.offsetHeight < 0) return
      const w = inner.clientWidth
      const h = inner.clientHeight - foot
      const q = (now / 1000) * 0.32
      const to = pointer ?? [w * (0.5 + 0.4 * Math.cos(q)), w < BREAKPOINT.md ? h * 0.1 : h * (0.5 + 0.42 * Math.sin(q))]
      ;([[near, 9, 'a'], [far, 4.2, 'b']] as const).forEach(([point, speed, name]) => {
        const k = 1 - Math.exp(-dt * speed * (pointer ? 1 : 0.35))
        point[0]! += (to[0]! - point[0]!) * k
        point[1]! += (to[1]! - point[1]!) * k
        editor.style.setProperty(`--${name}x`, `${point[0]!.toFixed(1)}px`)
        editor.style.setProperty(`--${name}y`, `${point[1]!.toFixed(1)}px`)
      })
      const y0 = column.offsetTop + Number(gsap.getProperty(column, 'y'))
      let closest = 1e4
      boxes.forEach((box, n) => {
        if (n > index) return
        const dx = Math.max(column.offsetLeft + box.l - near[0]!, 0, near[0]! - column.offsetLeft - box.r)
        const dy = Math.max(y0 + box.t - near[1]!, 0, near[1]! - y0 - box.b)
        closest = Math.min(closest, Math.hypot(dx, dy))
      })
      see += (smooth(15, 150, closest) - see) * (1 - Math.exp(-dt * 7))
      editor.style.opacity = (see * REVEAL).toFixed(3)
    }

    const liquid = liquidFilter(column, refs.liquid.value!)
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const box = inner.getBoundingClientRect()
      const next: [number, number] = [event.clientX - box.left, event.clientY - box.top]
      liquid.stir(next[0] / box.width - 0.5, next[1] / box.height - 0.5, pointer ? Math.hypot(next[0] - pointer[0], next[1] - pointer[1]) : 0)
      pointer = next
    }
    const leave = () => (pointer = null)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    speak(true)
    const stopTick = useTick((now, dt) => {
      speak()
      glide(now, dt)
    })

    return () => {
      stopTick()
      added.remove()
      liquid.destroy()
      gsap.killTweensOf([counter, column, ...lines, ...words.flat()])
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      clearStyles(column, editor, gauge, ...lines)
      num.textContent = FACTS[0]!.value.toLocaleString('en-US')
      label.textContent = FACTS[0]!.label
      tally.dataset.at = '0'
    }
  })
}
