import { gsap } from 'gsap'
import { motionPaused } from '@/three/loop'

export function liquidFilter(target: HTMLElement, filter: SVGFilterElement) {
  const offset = filter.querySelector('feOffset')!
  const displace = filter.querySelector('feDisplacementMap')!
  const state = { x: 0, y: 0, scale: 0 }
  const apply = () => {
    offset.setAttribute('dx', state.x.toFixed(1))
    offset.setAttribute('dy', state.y.toFixed(1))
    displace.setAttribute('scale', state.scale.toFixed(2))
    target.style.filter = state.scale > 0.05 ? `url(#${filter.id})` : ''
  }
  const drift = { duration: 0.9, ease: 'power3.out', onUpdate: apply }
  const toX = gsap.quickTo(state, 'x', drift)
  const toY = gsap.quickTo(state, 'y', drift)
  let settle: gsap.core.Tween | undefined

  return {
    stir(x: number, y: number, distance: number) {
      if (motionPaused.value) return
      toX(x * 40)
      toY(y * 24)
      gsap.to(state, { scale: Math.min(5, 1.5 + distance * 0.2), duration: 0.35, ease: 'power2.out', overwrite: 'auto', onUpdate: apply })
      settle?.kill()
      settle = gsap.delayedCall(0.4, () => void gsap.to(state, { scale: 0, duration: 1.1, ease: 'power2.inOut', overwrite: 'auto', onUpdate: apply }))
    },
    destroy() {
      settle?.kill()
      gsap.killTweensOf(state)
      toX.tween.kill()
      toY.tween.kill()
      target.style.filter = ''
    },
  }
}
