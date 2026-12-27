import { AFTER, BEFORE, DEPS, HIDDEN, TREE } from './data'
import { rng } from './rng'
import type { Reach, ReachMode, Region, RegionKey, Repo, RepoFile } from './types'

export const COLOR_TOKENS: Record<RegionKey, string> = {
  web: '--blue',
  api: '--cyan',
  core: '--red',
  schema: '--green',
  worker: '--code-dim',
  infra: '--grey-77',
}

export const DARK_COLOR_TOKENS: Record<RegionKey, string> = {
  web: '--blue-on-dark',
  api: '--cyan-on-dark',
  core: '--red-on-dark',
  schema: '--green',
  worker: '--code-dim',
  infra: '--grey-9a',
}

const STOP = /^(what|which|who|where|when|does|is|are|the|a|an|if|i|in|on|of|to|my|change|changed|changes|touch|break|breaks|call|calls|uses|use|used|import|imports|depend|depends|ts|tsx|and|or|it|that|this|do|how|file|happens|handled|refreshed)$/

const camel = (name: string) => name.replace(/\.(test\.)?tsx?$/, '').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
const specOf = (path: string) => '@/' + path.replace(/\.tsx?$/, '')

export function makeRepo(): Repo {
  const files: RepoFile[] = []
  const bySpec: Record<string, number> = {}
  const byPath: Record<string, number> = {}
  const rand = rng(11)
  const regions: Region[] = TREE.map(([key, path, names]) => {
    const region: Region = { key, path, label: path.split('/').pop()!.toUpperCase(), color: COLOR_TOKENS[key], ids: [] }
    for (const rel of names.split(' ')) {
      const full = `${path}/${rel}`
      const id = files.length
      files.push({ id, path: full, name: rel.split('/').pop()!, rel, region: key, imports: [], hidden: HIDDEN.has(full), text: '' })
      region.ids.push(id)
      bySpec[specOf(full)] = id
      byPath[full] = id
    }
    return region
  })
  const regionOf = Object.fromEntries(regions.map((r) => [r.key, r]))

  const parseImports = (text: string) => [
    ...new Set([...text.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => bySpec[m[1]!]).filter((id) => id !== undefined)),
  ]

  for (const f of files) {
    const written = BEFORE[f.path] ?? AFTER[f.path]
    if (written) {
      f.text = written
      f.imports = parseImports(written)
      continue
    }
    const wanted = 1 + Math.floor(rand() * 4)
    for (let guard = 0; f.imports.length < wanted && guard < 30; guard++) {
      const kinds = DEPS[f.region]
      const pool = regionOf[kinds[Math.floor(rand() * kinds.length)]!]!.ids
      const pick = pool[Math.floor(Math.pow(rand(), 0.6) * pool.length)]!
      const other = files[pick]!
      if (other.hidden || pick === f.id || f.imports.includes(pick)) continue
      if (other.region === f.region && pick <= f.id) continue
      if (f.region === 'worker' && other.region === 'api' && !other.path.includes('/services/')) continue
      f.imports.push(pick)
    }
    const name = camel(f.name)
    const lines = f.imports.map((i) => `import * as ${camel(files[i]!.name)} from "${specOf(files[i]!.path)}"`)
    if (lines.length) lines.push('')
    if (f.name.endsWith('tsx')) lines.push(`export function ${name[0]!.toUpperCase()}${name.slice(1)}() {`, `  return <section data-name="${name}" />`, '}', '')
    else lines.push(`export function ${name}() {`, '  // body trimmed for the demo', '}', '')
    f.text = lines.join('\n')
  }

  function summary(hops: Record<number, number>): Reach {
    const ids = Object.keys(hops).map(Number)
    const touched = ids.filter((i) => hops[i]! > 0)
    return {
      hops,
      ids,
      count: ids.length - 1,
      direct: ids.filter((i) => hops[i] === 1).length,
      depth: Math.max(0, ...ids.map((i) => hops[i]!)),
      regions: new Set(touched.map((i) => files[i]!.region)).size,
    }
  }

  function reach(id: number, mode: ReachMode): Reach {
    const hops: Record<number, number> = { [id]: 0 }
    if (mode === 'locate') return summary(hops)
    const queue = [id]
    while (queue.length) {
      const at = queue.shift()!
      const depth = hops[at]! + 1
      if ((mode === 'callers' || mode === 'dependencies') && depth > 1) break
      const next = mode === 'dependencies' ? files[at]!.imports : files.filter((f) => !f.hidden && f.imports.includes(at)).map((f) => f.id)
      for (const n of next) {
        if (hops[n] === undefined && !files[n]!.hidden) {
          hops[n] = depth
          queue.push(n)
        }
      }
    }
    return summary(hops)
  }

  function ask(question: string) {
    const words = question.toLowerCase().replace(/[^a-z0-9\-/. ]/g, ' ').split(/[\s/.]+/).filter((w) => w && !STOP.test(w))
    const mode: ReachMode = /break|impact|affect|blast|change|touch/i.test(question)
      ? 'impact'
      : /call|who|uses/i.test(question) ? 'callers' : /depend|import|need/i.test(question) ? 'dependencies' : 'locate'
    const scored = files.filter((f) => !f.hidden).map((f) => {
      const base = f.name.replace(/\.tsx?$/, '')
      let score = 0
      for (const w of words) {
        const stem = w.replace(/s$/, '')
        if (base === w || base === stem) score += 6
        else if (base.includes(stem)) score += 3
        else if (f.path.includes(stem)) score += 1
        else if (stem.length > 3 && f.text.toLowerCase().includes(stem)) score += 0.5
      }
      return { id: f.id, score }
    })
    const best = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.id - b.id)
    return { mode, ids: best.slice(0, 3).map((x) => x.id) }
  }

  function setText(id: number, text: string) {
    const file = files[id]!
    const before = file.imports.join()
    file.text = text
    file.imports = parseImports(text)
    return before !== file.imports.join()
  }

  return { files, regions, regionOf, bySpec, byPath, original: files.map((f) => f.text), setText, reach, ask }
}
