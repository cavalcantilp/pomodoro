import { Capacitor, registerPlugin } from '@capacitor/core'
import type { Mode } from './timer.ts'

/**
 * Ce que seule l'appli Android sait faire : masquer les barres du téléphone et
 * programmer chez le système une alarme de fin, qui sonne même écran verrouillé.
 * Sur le web, ces fonctions ne font rien.
 */
export const isNativeApp = Capacitor.isNativePlatform()

/** Adresse fixe du dernier APK publié par .github/workflows/android.yml. */
export const APK_URL = 'https://github.com/cavalcantilp/pomodoro/releases/download/android-latest/Pomodoro.apk'

/** Proposer l'APK : sur le site, depuis un téléphone Android. */
export const canOfferApk = import.meta.env.PROD && !isNativeApp && /Android/i.test(navigator.userAgent)

/** Plugin maison de l'APK (ScreenPlugin.java). */
interface ScreenPlugin {
  set(options: { immersive: boolean; awake: boolean }): Promise<void>
}
const Screen = registerPlugin<ScreenPlugin>('Screen')

export function setNativeScreen(immersive: boolean, awake: boolean): void {
  if (isNativeApp) Screen.set({ immersive, awake }).catch(() => {})
}

const NOTIFICATION_ID = 2500
const LOUD = 'fin'
const QUIET = 'fin-discrete'
/** L'alarme part juste après la fin : si l'appli est à l'écran, elle a le temps de l'annuler et sonne elle-même. */
const GRACE_MS = 1500

const TEXTS: Record<Mode, { title: string; body: string }> = {
  focus: { title: 'C’est mûr !', body: 'Une tomate de plus. Place au repos.' },
  short: { title: 'Repos fini', body: 'On se concentre ?' },
  long: { title: 'Repos fini', body: 'On se concentre ?' },
}

/** Dernière demande : une programmation lente ne doit pas survivre à un arrêt. */
let request = 0

export async function scheduleEndAlarm(endsAt: number, mode: Mode, sound: boolean): Promise<void> {
  if (!isNativeApp) return
  const mine = ++request
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    let permission = await LocalNotifications.checkPermissions()
    if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale')
      permission = await LocalNotifications.requestPermissions()
    if (permission.display !== 'granted') return
    await LocalNotifications.createChannel({ id: LOUD, name: 'Fin du minuteur', importance: 5, visibility: 1, vibration: true })
    await LocalNotifications.createChannel({ id: QUIET, name: 'Fin du minuteur, sans son', importance: 2, visibility: 1 })
    if (mine !== request || endsAt <= Date.now()) return
    await LocalNotifications.schedule({
      notifications: [
        {
          id: NOTIFICATION_ID,
          ...TEXTS[mode],
          channelId: sound ? LOUD : QUIET,
          smallIcon: 'ic_stat_pomodoro',
          autoCancel: true,
          schedule: { at: new Date(endsAt + GRACE_MS), allowWhileIdle: true },
        },
      ],
    })
    // Arrêt demandé pendant la programmation.
    if (mine !== request) await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] })
  } catch {
    // Échec côté système : le minuteur à l'écran reste fonctionnel.
  }
}

export async function cancelEndAlarm(): Promise<void> {
  if (!isNativeApp) return
  request++
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] })
  } catch {
    // Rien à annuler.
  }
}
