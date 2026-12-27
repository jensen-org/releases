import { gsap } from 'gsap'
import { reactive, type Ref } from 'vue'
import { appCommands } from '@/lib/appBus'
import { clearStyles, docTop, HEADER, smooth, useMotion, useTick, viewHeight } from './motion'
import { addZone, step } from './scroll'

export const SCREENS = [
  { title: 'Run the agent', text: 'The agent reads the map, writes a plan and waits. Then it builds on its own branch.', command: 'work' },
  { title: 'Trace a file', text: 'Every file a change to money.ts can reach, up to five imports away. Try another file.', command: 'graph' },
  { title: 'Edit the code', text: 'Type in the editor. Change an import and the graph follows.', command: 'edit' },
  { title: 'Follow pipelines', text: 'CI runs from each repository you follow, next to the code graph.', command: 'pipelines' },
  { title: 'Map the infrastructure', text: 'Your Terraform as a map. The thick outline is what’s about to change.', command: 'infra' },
  { title: 'Inspect the cost', text: 'One session’s tokens, time, compactions and commands.', command: 'cost' },
]

export function useDeck(root: Ref<HTMLElement | null>) {
  const shown = reactive([0, 1])
  let skip = () => {}

  useMotion(root, () => {
    const section = root.value!
    const screens = [...section.querySelectorAll<HTMLElement>('.screen')]
    const kept: number[] = []
    let current = 0
    let busy = false
    let ready = false
    let tween: gsap.core.Tween | undefined
    const timers: gsap.core.Tween[] = []
    const later = (seconds: number, run: () => void) => timers.push(gsap.delayedCall(seconds, run))

    const zone = {
      root: section,
      count: SCREENS.length,
      gap: 0.6,
      at: (i: number) => Math.round(docTop(section) - HEADER + i * 0.6 * viewHeight()),
    }
    const added = addZone({ ...zone, need: (i) => (i < SCREENS.length - 1 ? 650 : 0) })
    skip = added.next

    const dress = (i: number) => {
      if (i < 0 || i >= SCREENS.length || kept[i % 2] === i) return
      kept[i % 2] = i
      shown[i % 2] = i
      appCommands.emit({ channel: i % 2 ? 'b' : 'a', command: SCREENS[i]!.command })
    }

    const lay = (under: number, over: number, k: number) => {
      const a = screens[under % 2]!
      const b = screens[over % 2]!
      a.style.zIndex = '1'
      b.style.zIndex = '2'
      a.style.visibility = k >= 1 ? 'hidden' : 'visible'
      b.style.visibility = k <= 0 ? 'hidden' : 'visible'
      a.style.transform = `translate3d(0,${(-16 * k).toFixed(3)}%,0)`
      b.style.transform = `translate3d(0,${(100 * (1 - k)).toFixed(3)}%,0)`
      const radius = (28 * (1 - smooth(0.82, 1, k))).toFixed(1)
      b.style.borderRadius = `${radius}px ${radius}px 0 0`
      ;(a.lastElementChild as HTMLElement).style.opacity = (0.5 * k).toFixed(3)
      ;(b.lastElementChild as HTMLElement).style.opacity = '0'
    }

    lay(0, 1, 0)
    later(0.9, () => {
      current = step(zone)
      dress(current)
      lay(current, current + 1, 0)
      ready = true
      later(1.2, () => !busy && dress(current + 1))
    })

    const stopTick = useTick(() => {
      if (!ready || busy) return
      const want = step(zone)
      if (want === current) return
      const from = current
      const to = from + (want > from ? 1 : -1)
      const up = to > from
      busy = true
      dress(to)
      const state = { k: up ? 0 : 1 }
      const apply = () => (up ? lay(from, to, state.k) : lay(to, from, state.k))
      apply()
      tween = gsap.to(state, {
        k: up ? 1 : 0,
        duration: Math.abs(want - from) > 1 ? 0.6 : 1.1,
        delay: 0.05,
        ease: 'power3.inOut',
        onUpdate: apply,
        onComplete: () => {
          busy = false
          current = to
          later(0.5, () => current === to && !busy && dress(to + 1))
        },
      })
    })

    return () => {
      stopTick()
      added.remove()
      tween?.kill()
      timers.forEach((t) => t.kill())
      clearStyles(...screens, ...screens.map((s) => s.lastElementChild))
      shown.splice(0, 2, 0, 1)
    }
  })

  return { shown, skip: () => skip() }
}
