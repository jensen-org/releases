import { pie } from 'd3-shape'
import { token } from './token'
import type { GraphLayout, ImportEdge, NodePosition, RegionArc, RegionKey, Repo } from './types'

export function layout(repo: Repo, radius: number): GraphLayout {
  const { files, regions } = repo
  const visible = regions.map((r) => r.ids.filter((i) => !files[i]!.hidden))
  const gap = 0.1
  const slices = pie<number>()
    .value((count) => count + 1)
    .sort(null)
    .startAngle(-Math.PI / 2)
    .endAngle((3 * Math.PI) / 2)
    .padAngle(gap)(visible.map((ids) => ids.length))

  const pos: NodePosition[] = []
  const arcs: RegionArc[] = slices.map((slice, n) => {
    const region = regions[n]!
    const color = token(region.color)
    const from = slice.startAngle + gap / 2
    const to = slice.endAngle - gap / 2
    const step = (to - from) / (slice.data + 1)
    visible[n]!.forEach((id, j) => {
      const a = from + step * (j + 1)
      pos[id] = { a, x: Math.cos(a) * radius, y: Math.sin(a) * radius, c: color, key: region.key }
    })
    return { from, to, mid: (from + to) / 2, c: color, label: region.label, key: region.key }
  })

  const mid = Object.fromEntries(arcs.map((a) => [a.key, a.mid])) as Record<RegionKey, number>
  const degree: Record<number, number> = {}
  const edges: ImportEdge[] = []
  for (const f of files) {
    if (f.hidden) continue
    for (const t of f.imports) {
      const target = files[t]!
      if (target.hidden) continue
      degree[t] = (degree[t] ?? 0) + 1
      const A = pos[f.id]!
      const B = pos[t]!
      const same = f.region === target.region
      const k = same ? 0.52 : 0.3
      const ma = same ? A.a * 0.3 + mid[f.region] * 0.7 : mid[f.region]
      const mb = same ? B.a * 0.3 + mid[f.region] * 0.7 : mid[target.region]
      edges.push({ s: f.id, t, c: A.c, c2: B.c, p: [A.x, A.y, Math.cos(ma) * radius * k, Math.sin(ma) * radius * k, Math.cos(mb) * radius * k, Math.sin(mb) * radius * k, B.x, B.y] })
    }
  }
  return { pos, arcs, edges, degree }
}

export function unit(repo: Repo) {
  return { repo, g: { x: 0, y: 0, r: 1 }, ...layout(repo, 1) }
}
