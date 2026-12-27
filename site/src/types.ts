export type AppChannel = 'main' | 'a' | 'b'

export type ReliefKind = number

export interface ReliefHandle {
  cx: number
  cy: number
  k: number
  yaw: number
  calm: number
  flow: number
  kick: number
  ridge: number | null
  off: boolean
  hidden: boolean
  to(kind: ReliefKind): void
}

export interface Release {
  version: string
  publishedAt: string
  url: string
  builds: { format: 'dmg' | 'deb' | 'rpm'; name: string; size: number; url: string }[]
}
