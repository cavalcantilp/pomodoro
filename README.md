# Pomodoro

Minuteur pour se concentrer : une tomate 3D tourne sur elle-même et mûrit du vert au rouge pendant la concentration ou le repos. 100 % hors ligne, sans compte ni serveur. Même architecture que [FufsGym](https://github.com/cavalcantilp/FufsGym).

- **Site (PWA)** : https://cavalcantilp.github.io/pomodoro/
- **Application Android** : [Pomodoro.apk](https://github.com/cavalcantilp/pomodoro/releases/download/android-latest/Pomodoro.apk)

## Fonctionnalités

- **Trois minuteurs** : concentration (grosse tomate), repos (tomate cerise), repos long (olivette).
- **Durées** : dans les réglages, ou en faisant tourner la tomate du doigt.
- **Plein écran** pendant le minuteur : il ne reste que la tomate et le temps ; un appui rappelle les commandes. L'écran reste allumé.
- **Tomate oubliée** : sans action après la fin, elle pourrit lentement ; les mouches arrivent à 3 minutes (`rottenness` et `fliesAround` dans `src/lib/timer.ts`).
- **Récolte** : tomates du cycle en cours et total du jour.
- **Dix thèmes sombres**, dont cinq dégradés (`src/lib/themes.ts`).
- **Android** : une notification sonne à la fin, même écran verrouillé.

Toutes les données sont dans le stockage local de l'appareil.

## Développement

```bash
npm install
npm run dev       # serveur de développement
npm test          # tests du minuteur
npm run build     # build de production (tsc + vite)
```

## Publication

Chaque push sur `main` lance deux workflows :

- `deploy.yml` : site sur GitHub Pages (réglage à faire une fois : Settings → Pages → Source : GitHub Actions) ;
- `android.yml` : compile l'APK et le publie toujours à la même adresse. Il s'installe par-dessus la version précédente, sans perte de données.

La clé `android/app/pomodoro-sideload.keystore` est versionnée exprès, comme pour FufsGym : appli personnelle, hors Play Store. N'installer l'APK que depuis ce dépôt.

Première mise en place : [`docs/ADMIN.md`](docs/ADMIN.md).

## Organisation

- `src/lib/timer.ts` : logique du minuteur (fonctions pures, testées). On retient l'heure de fin, donc le temps reste juste après une mise en veille.
- `src/lib/tomato/` : la tomate en WebGL 2, sans bibliothèque ni modèle à charger. Couleurs de maturation dans `ripeColor`, formes dans `VARIETIES`.
- `src/lib/native.ts` et `android/…/ScreenPlugin.java` : plein écran et alarme de l'appli Android.
- `src/state/AppContext.tsx` : réglages, session, fin du minuteur.
- `src/components/`, `src/hooks/`, `src/styles/global.css` : interface.

## Limite

Sur le site (sans l'APK), la clochette n'est pas fiable si le navigateur est en arrière-plan ou si l'écran est verrouillé à la main.

Polices Anton et DM Sans, licence OFL (`src/assets/fonts/`).
