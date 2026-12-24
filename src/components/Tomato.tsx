import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { LIMITS, MODE_SETTING, minutesOf } from '../lib/settings.ts'
import { ambientOf } from '../lib/themes.ts'
import { fliesAround, ripeness, rottenness } from '../lib/timer.ts'
import { createTomato, type TomatoRenderer } from '../lib/tomato/renderer.ts'
import { useApp } from '../state/AppContext.tsx'
import tomate from '../assets/tomate.png'

/** Glissement (px) qui vaut une minute, comme on remonte un minuteur de cuisine. */
const PX_PER_MINUTE = 13
const TAP_PX = 8

/**
 * La tomate et sa zone tactile. À l'arrêt, la tourner règle la durée ; pendant
 * le minuteur, elle tourne librement et un simple appui affiche les commandes.
 */
export function Tomato({ stage, onTap }: { stage: RefObject<HTMLDivElement | null>; onTap: () => void }) {
  const { session, settings, updateSettings, active } = useApp()
  const ambient = useMemo(() => ambientOf(settings.theme), [settings.theme])
  const canvas = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<TomatoRenderer | null>(null)
  const [flat, setFlat] = useState(false)
  const latest = useRef({ session, ambient })
  latest.current = { session, ambient }

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      const { session: s, ambient: sky } = latest.current
      const rect = stage.current?.getBoundingClientRect()
      const speed = s.status === 'paused' ? 0 : s.status === 'done' ? 1.1 - 0.75 * rottenness(s, Date.now()) : 0.46
      // Minuteur actif : la tomate s'approche un peu.
      const zoom = s.status === 'running' || s.status === 'paused' ? 0.13 : 0
      return {
        mode: s.mode,
        ripe: ripeness(s, Date.now()),
        rot: rottenness(s, Date.now()),
        flies: fliesAround(s, Date.now()),
        spin: calm.matches ? speed * 0.25 : speed,
        sky,
        box: rect
          ? {
              x: rect.left - (rect.width * zoom) / 2,
              y: rect.top - (rect.height * zoom) / 2,
              width: rect.width * (1 + zoom),
              height: rect.height * (1 + zoom),
            }
          : { x: 0, y: 0, width: 300, height: 300 },
      }
    }
    try {
      renderer.current = createTomato(canvas.current!, read)
    } catch (error) {
      console.error(error)
    }
    if (!renderer.current) setFlat(true)
    return () => {
      renderer.current?.destroy()
      renderer.current = null
    }
  }, [stage])

  const drag = useRef<{ x: number; startX: number; at: number; speed: number; minutes: number; moved: boolean } | null>(null)
  const key = MODE_SETTING[session.mode]
  const [min, max] = LIMITS[key]
  const adjustable = session.status === 'idle'

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      x: event.clientX,
      startX: event.clientX,
      at: event.timeStamp,
      speed: 0,
      minutes: minutesOf(settings, session.mode),
      moved: false,
    }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    if (Math.abs(event.clientX - d.startX) > TAP_PX) d.moved = true
    if (!d.moved) return
    const radius = Math.min(event.currentTarget.clientWidth, event.currentTarget.clientHeight) * 0.36
    const delta = (event.clientX - d.x) / radius
    const dt = Math.max((event.timeStamp - d.at) / 1000, 0.004)
    renderer.current?.turn(delta)
    d.speed = d.speed * 0.6 + (delta / dt) * 0.4
    d.x = event.clientX
    d.at = event.timeStamp
    if (!adjustable) return
    const wanted = d.minutes + Math.round((event.clientX - d.startX) / PX_PER_MINUTE)
    const value = Math.min(max, Math.max(min, wanted))
    if (value !== settings[key]) {
      updateSettings({ [key]: value })
      if (settings.vibration) navigator.vibrate?.(6)
    }
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) onTap()
    else if (event.timeStamp - d.at < 80) renderer.current?.fling(d.speed)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!adjustable) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onTap()
      }
      return
    }
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[event.key]
    if (!step) return
    event.preventDefault()
    updateSettings({ [key]: settings[key] + step })
    renderer.current?.turn(step * 0.12)
  }

  const semantics = adjustable
    ? {
        role: 'slider',
        'aria-label': 'Durée du minuteur',
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': settings[key],
        'aria-valuetext': `${settings[key]} minutes`,
      }
    : { role: 'button', 'aria-label': active ? 'Afficher les commandes' : 'Tomate mûre' }

  return (
    <>
      {flat ? null : <canvas ref={canvas} className="tomato" aria-hidden="true" />}
      <div
        ref={stage}
        className="stage"
        tabIndex={0}
        {...semantics}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKeyDown}
      >
        {flat ? <img className="tomato-flat" src={tomate} alt="" /> : null}
      </div>
    </>
  )
}
