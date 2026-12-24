import type { Mode } from '../lib/timer.ts'
import { useApp } from '../state/AppContext.tsx'

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'focus', label: 'Concentration' },
  { mode: 'short', label: 'Repos' },
  { mode: 'long', label: 'Repos long' },
]

export function ModeTabs() {
  const { session, choose } = useApp()
  return (
    <div className="modes" role="group" aria-label="Type de minuteur">
      {MODES.map(({ mode, label }) => (
        <button key={mode} type="button" aria-pressed={session.mode === mode} onClick={() => choose(mode)}>
          {label}
        </button>
      ))}
    </div>
  )
}
