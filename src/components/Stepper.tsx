import { useEffect, useId, useRef, useState } from 'react'
import { MinusIcon, PlusIcon } from './icons.tsx'

interface Props {
  label: string
  unit: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** Réglage chiffré : appui (maintenu pour défiler) sur − et +, ou saisie directe. */
export function Stepper({ label, unit, value, min, max, onChange }: Props) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const current = useRef(value)
  current.current = value
  const repeat = useRef<ReturnType<typeof setTimeout>>(undefined)

  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, current.current + delta))
    if (next !== current.current) onChange(next)
  }
  const release = () => clearTimeout(repeat.current)
  const press = (delta: number) => {
    let wait = 420
    const again = () => {
      step(delta)
      wait = Math.max(45, wait * 0.8)
      repeat.current = setTimeout(again, wait)
    }
    release()
    repeat.current = setTimeout(again, wait)
  }
  useEffect(() => release, [])

  const button = (delta: number, name: string, disabled: boolean) => (
    <button
      type="button"
      aria-label={`${name} : ${label}`}
      disabled={disabled}
      onClick={() => step(delta)}
      onPointerDown={() => press(delta)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      {delta < 0 ? <MinusIcon /> : <PlusIcon />}
    </button>
  )

  return (
    <div className="row">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        {button(-1, 'Diminuer', value <= min)}
        <span className="amount">
          <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            value={draft ?? value}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
            onBlur={() => {
              if (draft) onChange(Math.min(max, Math.max(min, Number(draft))))
              setDraft(null)
            }}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          />
          <small>{unit}</small>
        </span>
        {button(1, 'Augmenter', value >= max)}
      </div>
    </div>
  )
}
