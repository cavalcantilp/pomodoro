import { useEffect } from 'react'
import { useRemaining } from '../hooks/useRemaining.ts'
import { formatClock } from '../lib/timer.ts'
import { useApp } from '../state/AppContext.tsx'

export function Clock() {
  const { session, settings, active } = useApp()
  const [minutes, seconds] = formatClock(useRemaining(session, settings))

  useEffect(() => {
    document.title = active ? `${minutes}:${seconds} · Pomodoro` : 'Pomodoro'
  }, [active, minutes, seconds])

  if (session.status === 'done')
    return (
      <p className="clock clock-word" role="status">
        {session.mode === 'focus' ? 'C’est mûr !' : 'Repos fini'}
      </p>
    )

  return (
    <p className="clock" data-long={minutes.length > 2} role="timer" aria-label={`${Number(minutes)} minutes ${Number(seconds)} secondes`}>
      {/* Une case par chiffre : le temps ne tremble pas en défilant. */}
      {[...minutes].map((digit, i) => (
        <span key={`m${i}`}>{digit}</span>
      ))}
      <i>:</i>
      {[...seconds].map((digit, i) => (
        <span key={`s${i}`}>{digit}</span>
      ))}
    </p>
  )
}
