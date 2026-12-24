# Mise en place (agent Instinct)

Consigne à donner à Instinct avec `pomodoro.zip` en pièce jointe.

```text
MISSION : mettre en ligne l'application « Pomodoro » sur mon GitHub (compte cavalcantilp) et la rendre téléchargeable sur Android.

Pièce jointe : pomodoro.zip (projet complet, déjà configuré). Tout le code est écrit par Claude : ne modifie, ne reformate et n'ajoute aucun fichier.

RÈGLES
- 0 € : aucune carte bancaire, aucun service payant. Si un écran en demande, arrête-toi et préviens-moi.
- N'écris aucun mot de passe ni jeton dans le dépôt, un message ou un journal. Je me connecte moi-même.
- Ne touche à aucun autre dépôt (FufsGym, casa, wishlist, ouvaton…).
- Si un écran ne correspond pas à ce qui est décrit, dis-le au lieu de deviner.

1. CRÉER LE DÉPÔT
github.com/new → propriétaire cavalcantilp, nom exact « pomodoro » (minuscules), visibilité Public (nécessaire pour GitHub Pages gratuit et pour télécharger l'APK sans compte). Ne coche ni README, ni .gitignore, ni licence.

2. ENVOYER LE PROJET
Décompresse le zip. Le contenu du dossier « pomodoro » doit se trouver à la racine du dépôt, y compris les éléments cachés .github et .gitignore.
Avec un terminal :
  unzip pomodoro.zip && cd pomodoro
  git init -b main
  git add -A
  git commit -m "Pomodoro : première version"
  git remote add origin https://github.com/cavalcantilp/pomodoro.git
  git push -u origin main
Contrôle : le dépôt affiche .github, android, docs, public, src, package.json et package-lock.json.
Si tu n'as pas de terminal, n'envoie pas les fichiers à la main : crée seulement le dépôt en cochant « Add a README file », puis préviens-moi. Claude enverra le code.

3. ACTIVER LE SITE
Dépôt pomodoro → Settings → Pages → Build and deployment → Source : « GitHub Actions ».
Puis onglet Actions → « Deploy to GitHub Pages » → Run workflow → branche main. (Un premier échec avant ce réglage est normal.)

4. FABRIQUER L'APPLICATION ANDROID
Onglet Actions → « Build Android APK ». Il démarre seul à l'envoi du code ; sinon Run workflow → branche main. Attends la fin.

5. VÉRIFIER
[ ] Les deux workflows sont verts.
[ ] https://cavalcantilp.github.io/pomodoro/ affiche une tomate verte et « 25:00 ».
[ ] https://github.com/cavalcantilp/pomodoro/releases/download/android-latest/Pomodoro.apk télécharge un fichier.

SI UN WORKFLOW ÉCHOUE
Ne corrige rien. Ouvre l'étape en rouge, copie les 40 dernières lignes du journal et envoie-les-moi avec le nom du workflow et de l'étape.

À LA FIN
Envoie-moi l'adresse du site, le lien de l'APK et tout écart rencontré.
```
