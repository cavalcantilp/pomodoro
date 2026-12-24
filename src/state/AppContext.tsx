import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ringBell, wakeBell } from '../lib/bell.ts'
import { clampSetting, DEFAULT_SETTINGS, LIMITS, type NumericSetting, type Settings } from '../lib/settings.ts'
import { cancelEndAlarm, isNativeApp, scheduleEndAlarm, setNativeScreen } from '../lib/native.ts'
import { load, save, STORAGE_KEYS } from '../lib/storage.ts'
import { DEFAULT_THEME, isTheme, THEMES } from '../lib/themes.ts'
import * as timer from '../lib/timer.ts'
import type { Mode, Session } from '../lib/timer.ts'
import { enterFullscreen, useLeaveFullscreen } from '../hooks/useFullscreen.ts'
import { useWakeLock } from '../hooks/useWakeLock.ts'

/** Le temps d'admirer la tomate mûre avant d'enchaîner tout seul. */
const CHAIN_DELAY_MS = 5000

/** Durée pendant laquelle l'écran reste allumé après la fin, sans action. */
const LINGER_MS = 6 * 60_000

interface AppState {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  resetSettings: () => void
  session: Session
  /** Vrai de l'appui sur « Démarrer » jusqu'à la fin, pauses comprises. */
  active: boolean
  begin: (mode?: Mode) => void
  pause: () => void
  resume: () => void
  stop: () => void
  choose: (mode: Mode) => void
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = load(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
    return isTheme(saved.theme) ? saved : { ...saved, theme: DEFAULT_THEME }
  })
  const [session, setSession] = useState<Session>(() =>
    timer.settle(load(STORAGE_KEYS.session, timer.EMPTY_SESSION), Date.now()),
  )
  const { status, endsAt, mode } = session
  const active = status === 'running' || status === 'paused'

  const { theme } = settings

  useLayoutEffect(() => {
    const { bg, glow, backdrop } = THEMES[theme]
    const root = document.documentElement
    root.style.setProperty('--bg', bg)
    root.style.setProperty('--glow', glow)
    if (backdrop) root.style.setProperty('--backdrop', backdrop)
    else root.style.removeProperty('--backdrop')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  }, [theme])

  useEffect(() => save(STORAGE_KEYS.settings, settings), [settings])
  useEffect(() => save(STORAGE_KEYS.session, session), [session])
  // Après la fin, l'écran reste allumé le temps que la tomate pourrisse, puis il se repose.
  const [lingering, setLingering] = useState(false)
  useEffect(() => {
    const left = status === 'done' ? endsAt + LINGER_MS - Date.now() : 0
    setLingering(left > 0)
    if (left <= 0) return
    const timeout = setTimeout(() => setLingering(false), left)
    return () => clearTimeout(timeout)
  }, [status, endsAt])
  const awake = status === 'running' || lingering
  useWakeLock(awake)
  useLeaveFullscreen(active)
  useEffect(() => setNativeScreen(active && settings.fullscreen, awake), [active, awake, settings.fullscreen])

  // Appli Android : l'alarme du système prend le relais si l'écran est verrouillé.
  useEffect(() => {
    if (status === 'running') void scheduleEndAlarm(endsAt, mode, settings.sound)
    else if (status !== 'done' || document.visibilityState === 'visible') void cancelEndAlarm()
  }, [status, endsAt, mode, settings.sound])

  // Fin du minuteur : à l'heure dite, ou dès le retour au premier plan.
  useEffect(() => {
    if (status !== 'running') return
    const check = () => setSession((s) => timer.settle(s, Date.now()))
    const timeout = setTimeout(check, Math.max(endsAt - Date.now(), 0) + 10)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', check)
    }
  }, [status, endsAt])

  const before = useRef(status)
  useEffect(() => {
    const finished = before.current === 'running' && status === 'done'
    before.current = status
    // Appli Android en arrière-plan : la notification sonne déjà.
    if (!finished || (isNativeApp && document.hidden)) return
    if (settings.sound) ringBell()
    if (settings.vibration) navigator.vibrate?.([220, 120, 220, 120, 420])
  }, [status, settings.sound, settings.vibration])

  // Enchaînement automatique, seulement si la fin vient d'être vue.
  useEffect(() => {
    if (status !== 'done' || !settings.autoChain || Date.now() - endsAt > 2 * CHAIN_DELAY_MS) return
    const timeout = setTimeout(
      () => setSession((s) => (s.status === 'done' ? timer.start(s, settings, Date.now(), timer.nextMode(s, settings)) : s)),
      CHAIN_DELAY_MS,
    )
    return () => clearTimeout(timeout)
  }, [status, endsAt, settings])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch }
      for (const key of Object.keys(LIMITS) as NumericSetting[]) next[key] = clampSetting(key, next[key])
      return next
    })
  }, [])

  const begin = useCallback(
    (mode?: Mode) => {
      if (settings.sound) wakeBell()
      if (settings.fullscreen) enterFullscreen()
      setSession((s) => timer.start(s, settings, Date.now(), mode ?? s.mode))
    },
    [settings],
  )

  const value = useMemo<AppState>(
    () => ({
      settings,
      updateSettings,
      resetSettings: () => setSettings(DEFAULT_SETTINGS),
      session,
      active,
      begin,
      pause: () => setSession((s) => timer.pause(s, Date.now())),
      resume: () => {
        if (settings.fullscreen) enterFullscreen()
        setSession((s) => timer.resume(s, Date.now()))
      },
      stop: () => setSession(timer.stop),
      choose: (mode) => setSession((s) => timer.choose(s, mode)),
    }),
    [settings, updateSettings, session, active, begin],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp doit être utilisé dans <AppProvider>')
  return value
}
