import { dayKey } from '../lib/date.ts'
import { useApp } from '../state/AppContext.tsx'
import tomate from '../assets/tomate.png'

/** Les tomates du cycle en cours, et le total du jour. */
export function Harvest() {
  const { session, settings } = useApp()
  const today = session.harvest[dayKey(Date.now())] ?? 0
  const ripe = today ? Math.min(session.cycle, settings.longEvery) : 0
  return (
    <footer className="harvest">
      <div className="crate" aria-hidden="true">
        {Array.from({ length: settings.longEvery }, (_, i) => (
          <img key={i} src={tomate} alt="" data-ripe={i < ripe} />
        ))}
      </div>
      <p>
        {today === 0
          ? 'Aucune tomate récoltée aujourd’hui'
          : today === 1
            ? '1 tomate récoltée aujourd’hui'
            : `${today} tomates récoltées aujourd’hui`}
      </p>
    </footer>
  )
}
