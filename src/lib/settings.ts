import { DEFAULT_THEME, type ThemeId } from './themes.ts'
import type { Mode } from './timer.ts'

export interface Settings {
  focusMin: number
  shortMin: number
  longMin: number
  /** Nombre de tomates avant une pause longue. */
  longEvery: number
  autoChain: boolean
  fullscreen: boolean
  sound: boolean
  vibration: boolean
  theme: ThemeId
}

export const DEFAULT_SETTINGS: Settings = {
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoChain: false,
  fullscreen: true,
  sound: true,
  vibration: true,
  theme: DEFAULT_THEME,
}

export const LIMITS = {
  focusMin: [1, 120],
  shortMin: [1, 60],
  longMin: [1, 90],
  longEvery: [2, 8],
} as const satisfies Partial<Record<keyof Settings, readonly [number, number]>>

export type NumericSetting = keyof typeof LIMITS

export const MODE_SETTING = { focus: 'focusMin', short: 'shortMin', long: 'longMin' } as const satisfies Record<Mode, NumericSetting>

export function clampSetting(key: NumericSetting, value: number): number {
  const [min, max] = LIMITS[key]
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS[key]
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function minutesOf(settings: Settings, mode: Mode): number {
  return settings[MODE_SETTING[mode]]
}
