import type { CapacitorConfig } from '@capacitor/cli'

/** Appli Android : le code web est embarqué dans l'APK, rien n'est chargé à distance. */
const config: CapacitorConfig = {
  appId: 'com.cavalcantilp.pomodoro',
  appName: 'Pomodoro',
  webDir: 'dist',
  android: {
    backgroundColor: '#000000',
  },
  plugins: {
    // Heure et batterie en clair sur le fond noir, quel que soit le thème du téléphone.
    SystemBars: { style: 'DARK' },
    LocalNotifications: {
      smallIcon: 'ic_stat_pomodoro',
      iconColor: '#c8382a',
    },
  },
}

export default config
