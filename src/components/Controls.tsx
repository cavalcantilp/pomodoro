import { minutesOf } from '../lib/settings.ts'
import { nextMode } from '../lib/timer.ts'
import { useApp } from '../state/AppContext.tsx'

export function Controls() {
  const { session, settings, begin, pause, resume, stop, choose } = useApp()

  switch (session.status) {
    case 'idle':
      return (
        <div className="controls">
          <button type="button" className="main" onClick={() => begin()}>
            Démarrer
          </button>
        </div>
      )
    case 'running':
      return (
        <div className="controls">
          <button type="button" className="quiet" onClick={stop}>
            Arrêter
          </button>
          <button type="button" className="main" onClick={pause}>
            Pause
          </button>
        </div>
      )
    case 'paused':
      return (
        <div className="controls">
          <button type="button" className="quiet" onClick={stop}>
            Arrêter
          </button>
          <button type="button" className="main" onClick={resume}>
            Reprendre
          </button>
        </div>
      )
    case 'done': {
      const next = nextMode(session, settings)
      const label = next === 'focus' ? 'Se concentrer' : next === 'long' ? 'Repos long' : 'Repos'
      return (
        <div className="controls">
          <button type="button" className="quiet" onClick={() => choose('focus')}>
            {session.mode === 'focus' ? 'Passer le repos' : 'Terminer'}
          </button>
          <button type="button" className="main" onClick={() => begin(next)}>
            {label}, {minutesOf(settings, next)} min
          </button>
        </div>
      )
    }
  }
}
