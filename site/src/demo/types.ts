export type RegionKey = 'web' | 'api' | 'core' | 'schema' | 'worker' | 'infra'
export type ReachMode = 'impact' | 'callers' | 'dependencies' | 'locate'

export interface RepoFile { id: number; path: string; name: string; rel: string; region: RegionKey; imports: number[]; hidden: boolean; text: string }
export interface Region { key: RegionKey; path: string; label: string; color: string; ids: number[] }
export interface Reach { hops: Record<number, number>; ids: number[]; count: number; direct: number; depth: number; regions: number }
export interface Repo {
  files: RepoFile[]
  regions: Region[]
  regionOf: Record<string, Region>
  bySpec: Record<string, number>
  byPath: Record<string, number>
  original: string[]
  setText(id: number, text: string): boolean
  reach(id: number, mode: ReachMode): Reach
  ask(question: string): { mode: ReachMode; ids: number[] }
}

export interface NodePosition { a: number; x: number; y: number; c: string; key: RegionKey }
export interface RegionArc { from: number; to: number; mid: number; c: string; label: string; key: RegionKey }
export interface ImportEdge { s: number; t: number; c: string; c2: string; p: number[] }
export interface GraphLayout { pos: NodePosition[]; arcs: RegionArc[]; edges: ImportEdge[]; degree: Record<number, number> }
