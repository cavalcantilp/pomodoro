import { useEffect, useRef, useState } from 'react'
import { Clock } from './components/Clock.tsx'
import { Controls } from './components/Controls.tsx'
import { Harvest } from './components/Harvest.tsx'
import { SettingsIcon } from './components/icons.tsx'
import { ModeTabs } from './components/ModeTabs.tsx'
import { SettingsSheet } from './components/SettingsSheet.tsx'
import { Tomato } from './components/Tomato.tsx'
import { useNeglect } from './hooks/useNeglect.ts'
import { useApp } from './state/AppContext.tsx'

/** Durée d'affichage des commandes après un appui, en plein écran. */
const CONTROLS_MS = 4000

export function App() {
  const { session, active } = useApp()
  const stage = useRef<HTMLDivElement>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [taps, setTaps] = useState(0)
  const [awake, setAwake] = useState(true)
  const running = session.status === 'running'

  // En marche, il ne reste que la tomate et le temps ; un appui rappelle les commandes.
  useEffect(() => {
    setAwake(true)
    if (!running) return
    const timeout = setTimeout(() => setAwake(false), CONTROLS_MS)
    return () => clearTimeout(timeout)
  }, [running, taps])

  const neglect = useNeglect(session)

  const wake = () => setTaps((n) => n + 1)

  return (
    <main
      className="app"
      data-status={session.status}
      data-active={active}
      data-awake={awake || !running}
      onFocus={wake}
      // Un appui sur les chiffres rappelle aussi les commandes ; la tomate gère les siens.
      onClick={(event) => !stage.current?.contains(event.target as Node) && wake()}
    >
      <Tomato stage={stage} onTap={wake} />
      <header className="top" inert={active}>
        <ModeTabs />
        <button type="button" className="round" aria-label="Réglages" onClick={() => setSettingsOpen(true)}>
          <SettingsIcon />
        </button>
      </header>
      <section className="readout">
        <Clock />
        <p className="hint">
          {session.status === 'idle'
            ? 'Tournez la tomate pour changer la durée'
            : session.status === 'paused'
              ? 'En pause'
              : session.status === 'done'
                ? neglect
                : ' '}
        </p>
      </section>
      <Controls />
      <Harvest />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </main>
  )
}
