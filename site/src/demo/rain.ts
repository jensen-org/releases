import { rng } from './rng'
import { token } from './token'

export function rain(canvas: HTMLCanvasElement) {
  const x = canvas.getContext('2d')!
  const w = (canvas.width = canvas.clientWidth)
  const h = (canvas.height = canvas.clientHeight)
  const rand = rng(9)
  const drops = Array.from({ length: Math.floor(w / 16) }, () => -rand() * 30)
  const paper = token('--paper')
  const ink = token('--ink')
  const font = `14px ${token('--font-code')}`
  const step = () => {
    x.globalAlpha = 0.16
    x.fillStyle = paper
    x.fillRect(0, 0, w, h)
    x.globalAlpha = 1
    x.font = font
    x.fillStyle = ink
    drops.forEach((y, i) => {
      x.fillText(String.fromCharCode(33 + Math.floor(rand() * 93)), i * 16, y * 18)
      drops[i] = y * 18 > h && rand() > 0.95 ? 0 : y + 1
    })
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (let k = 0; k < 40; k++) step()
    return () => {}
  }
  const id = setInterval(step, 60)
  return () => clearInterval(id)
}
