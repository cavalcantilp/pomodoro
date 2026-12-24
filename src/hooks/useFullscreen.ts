import { useEffect } from 'react'
import { isNativeApp } from '../lib/native.ts'

/** À appeler dans un geste. Sans effet sur iPhone, où l'application installée occupe déjà l'écran. */
export function enterFullscreen(): void {
  // L'appli Android masque elle-même les barres du téléphone (setNativeScreen).
  if (isNativeApp || document.fullscreenElement) return
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})
}

/** Quitte le plein écran dès que le minuteur n'est plus actif. */
export function useLeaveFullscreen(active: boolean): void {
  useEffect(() => {
    if (!active && document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [active])
}
