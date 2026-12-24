import { useEffect, useState } from 'react'
import { remainingMs, type Session } from '../lib/timer.ts'
import type { Settings } from '../lib/settings.ts'

/** Temps restant, rafraîchi juste après chaque changement de seconde. */
export function useRemaining(session: Session, settings: Settings): number {
  const [, tick] = useState(0)
  const running = session.status === 'running'
  const left = remainingMs(session, settings, Date.now())

  useEffect(() => {
    if (!running) return
    const timeout = setTimeout(() => tick((n) => n + 1), (left % 1000) + 15)
    return () => clearTimeout(timeout)
  })

  return left
}
