import { useEffect, useRef } from 'react'
import { APK_URL, canOfferApk } from '../lib/native.ts'
import { LIMITS, type NumericSetting, type Settings } from '../lib/settings.ts'
import { THEMES, type ThemeId } from '../lib/themes.ts'
import { useApp } from '../state/AppContext.tsx'
import { CloseIcon } from './icons.tsx'
import { Stepper } from './Stepper.tsx'

type SwitchSetting = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings]

const NUMBERS: { key: NumericSetting; label: string; unit: string }[] = [
  { key: 'focusMin', label: 'Concentration', unit: 'min' },
  { key: 'shortMin', label: 'Repos', unit: 'min' },
  { key: 'longMin', label: 'Repos long', unit: 'min' },
  { key: 'longEvery', label: 'Repos long toutes les', unit: 'tomates' },
]

const SWITCHES: { key: SwitchSetting; label: string; help?: string }[] = [
  { key: 'autoChain', label: 'Enchaîner tout seul', help: 'Le repos puis la concentration démarrent sans appui.' },
  { key: 'fullscreen', label: 'Plein écran pendant le minuteur' },
  { key: 'sound', label: 'Clochette à la fin' },
  { key: 'vibration', label: 'Vibration' },
]

const THEME_IDS = Object.keys(THEMES) as ThemeId[]
const THEME_GROUPS = [
  { legend: 'Thème', ids: THEME_IDS.filter((id) => !THEMES[id].backdrop) },
  { legend: 'Dégradés', ids: THEME_IDS.filter((id) => THEMES[id].backdrop) },
]

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, updateSettings, resetSettings } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal()
    if (!open && dialog.current?.open) dialog.current.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="titre-reglages"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2 id="titre-reglages">Réglages</h2>
          <button type="button" className="round" aria-label="Fermer" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {NUMBERS.map(({ key, label, unit }) => (
          <Stepper
            key={key}
            label={label}
            unit={unit}
            value={settings[key]}
            min={LIMITS[key][0]}
            max={LIMITS[key][1]}
            onChange={(value) => updateSettings({ [key]: value })}
          />
        ))}
        <hr />
        {SWITCHES.map(({ key, label, help }) => (
          <label key={key} className="row">
            <span>
              {label}
              {help ? <small>{help}</small> : null}
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={settings[key]}
              onChange={(event) => updateSettings({ [key]: event.target.checked })}
            />
          </label>
        ))}
        <hr />
        {THEME_GROUPS.map(({ legend, ids }) => (
          <fieldset key={legend} className="themes">
            <legend>{legend}</legend>
            {ids.map((id) => (
              <label key={id}>
                <input type="radio" name="theme" checked={settings.theme === id} onChange={() => updateSettings({ theme: id })} />
                <i
                  style={{
                    background:
                      THEMES[id].backdrop ?? `radial-gradient(circle at 50% 40%, ${THEMES[id].glow}, ${THEMES[id].bg})`,
                  }}
                />
                {THEMES[id].label}
              </label>
            ))}
          </fieldset>
        ))}
        {canOfferApk ? (
          <a className="apk" href={APK_URL}>
            Télécharger l’application Android
          </a>
        ) : null}
        <button type="button" className="reset" onClick={resetSettings}>
          Rétablir les réglages d’origine
        </button>
      </div>
    </dialog>
  )
}
