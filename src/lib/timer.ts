import { dayKey } from './date.ts'
import { minutesOf, type Settings } from './settings.ts'

export type Mode = 'focus' | 'short' | 'long'
export type Status = 'idle' | 'running' | 'paused' | 'done'

/**
 * Le minuteur ne compte pas les secondes : il retient l'heure de fin. Le temps
 * reste donc exact même si le téléphone met l'application en veille.
 */
export interface Session {
  mode: Mode
  status: Status
  totalMs: number
  /** Heure de fin (ms), valable quand `status` vaut `running`. */
  endsAt: number
  /** Temps restant, valable quand `status` vaut `paused`. */
  leftMs: number
  /** Tomates mûries depuis la dernière pause longue. */
  cycle: number
  /** Tomates récoltées par jour (clé AAAA-MM-JJ). */
  harvest: Record<string, number>
}

export const EMPTY_SESSION: Session = {
  mode: 'focus',
  status: 'idle',
  totalMs: 0,
  endsAt: 0,
  leftMs: 0,
  cycle: 0,
  harvest: {},
}

export function remainingMs(s: Session, settings: Settings, now: number): number {
  if (s.status === 'running') return Math.min(Math.max(s.endsAt - now, 0), s.totalMs)
  if (s.status === 'paused') return s.leftMs
  if (s.status === 'done') return 0
  return minutesOf(settings, s.mode) * 60_000
}

/** Maturité : 0 au départ (verte), 1 à la fin (rouge). */
export function ripeness(s: Session, now: number): number {
  if (s.status === 'done') return 1
  if (s.status === 'idle' || s.totalMs <= 0) return 0
  const left = s.status === 'paused' ? s.leftMs : s.endsAt - now
  return Math.min(Math.max(1 - left / s.totalMs, 0), 1)
}

/** La tomate mûre qu'on oublie : elle pourrit peu à peu, puis attire les mouches. */
const ROT_STARTS_MS = 10_000
const ROT_ENDS_MS = 5 * 60_000
export const ROT_VISIBLE_MS = 60_000
export const FLIES_MS = 3 * 60_000
/** Les cinq mouches arrivent une à une, à partir de la troisième minute. */
const FLY_EVERY_MS = 25_000
const MAX_FLIES = 5

/** Temps écoulé depuis la fin sans action, ou 0 si le minuteur n'est pas terminé. */
export function neglectedMs(s: Session, now: number): number {
  return s.status === 'done' ? Math.max(now - s.endsAt, 0) : 0
}

/** Pourriture : 0 intacte, 1 complètement pourrie. */
export function rottenness(s: Session, now: number): number {
  return Math.min(Math.max((neglectedMs(s, now) - ROT_STARTS_MS) / (ROT_ENDS_MS - ROT_STARTS_MS), 0), 1)
}

export function fliesAround(s: Session, now: number): number {
  const late = neglectedMs(s, now) - FLIES_MS
  return late < 0 ? 0 : Math.min(1 + Math.floor(late / FLY_EVERY_MS), MAX_FLIES)
}

export function start(s: Session, settings: Settings, now: number, mode: Mode = s.mode): Session {
  const totalMs = minutesOf(settings, mode) * 60_000
  return { ...s, mode, status: 'running', totalMs, endsAt: now + totalMs, leftMs: 0 }
}

export function pause(s: Session, now: number): Session {
  if (s.status !== 'running') return s
  return { ...s, status: 'paused', leftMs: Math.max(s.endsAt - now, 0) }
}

export function resume(s: Session, now: number): Session {
  if (s.status !== 'paused') return s
  return { ...s, status: 'running', endsAt: now + s.leftMs }
}

export function stop(s: Session): Session {
  return { ...s, status: 'idle', totalMs: 0, leftMs: 0 }
}

export function choose(s: Session, mode: Mode): Session {
  return { ...stop(s), mode }
}

/** Termine le minuteur si l'heure est passée ; sans effet sinon, donc appelable à volonté. */
export function settle(s: Session, now: number): Session {
  if (s.status !== 'running' || now < s.endsAt) return s
  const done: Session = { ...s, status: 'done', leftMs: 0 }
  if (s.mode === 'long') return { ...done, cycle: 0 }
  if (s.mode === 'short') return done
  const day = dayKey(s.endsAt)
  // Première tomate du jour : le cycle de la veille est oublié.
  const cycle = s.harvest[day] ? s.cycle + 1 : 1
  return { ...done, cycle, harvest: { ...s.harvest, [day]: (s.harvest[day] ?? 0) + 1 } }
}

/** Ce qui suit logiquement le minuteur en cours. */
export function nextMode(s: Session, settings: Settings): Mode {
  if (s.mode !== 'focus') return 'focus'
  return s.cycle >= settings.longEvery ? 'long' : 'short'
}

export function formatClock(ms: number): [string, string] {
  const total = Math.ceil(ms / 1000)
  return [String(Math.floor(total / 60)).padStart(2, '0'), String(total % 60).padStart(2, '0')]
}
