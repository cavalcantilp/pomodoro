import { useEffect, useState } from 'react'
import { FLIES_MS, neglectedMs, ROT_VISIBLE_MS, type Session } from '../lib/timer.ts'

/** Ce que devient la tomate mûre qu'on laisse là. */
export function useNeglect(session: Session): string {
  const [, tick] = useState(0)
  const waited = neglectedMs(session, Date.now())
  const next = session.status !== 'done' ? 0 : waited < ROT_VISIBLE_MS ? ROT_VISIBLE_MS : waited < FLIES_MS ? FLIES_MS : 0

  useEffect(() => {
    if (!next) return
    const timeout = setTimeout(() => tick((n) => n + 1), next - waited + 20)
    return () => clearTimeout(timeout)
  })

  if (waited >= FLIES_MS) return 'Les mouches sont arrivées'
  if (waited >= ROT_VISIBLE_MS) return 'Votre tomate commence à pourrir'
  return '\u00a0'
}
