import { useEventBus } from '@vueuse/core'
import type { AppChannel } from '../types'

export interface AppCommand { channel: AppChannel; command: string }
export interface RegionTouch { region: string; count: number }

export const appCommands = useEventBus<AppCommand>('jensen:do')
export const regionTouches = useEventBus<RegionTouch>('jensen:touch')
