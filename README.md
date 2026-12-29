# Trident du Levant

Cette branche est indépendante de la branche `main`, qui contient La guerre de 1870.

Jeu de combat naval moderne en temps réel, pour Android. Scénarios et personnages fictifs ; caractéristiques des navires d'après des sources ouvertes, complétées par des estimations de jeu.

**Installer :** [télécharger l'APK](../../raw/trident/apk/trident-du-levant.apk), l'ouvrir sur le téléphone et autoriser l'installation. Android 8 ou plus récent.

**Mises à jour :** à chaque ouverture, l'application lit `maj/version.json`. S'il y a une version plus récente, elle propose de télécharger les fichiers modifiés, vérifie leur somme SHA-256, puis bascule. Sans Internet, elle garde la version présente. Si une version téléchargée ne démarre pas quatre fois de suite, elle est abandonnée.

- `jeu/` : le jeu ; `appli.js` : son lien avec Android
- `app/` : l'application ; `apk/` : l'APK signé
- `outils/publier.py` : prépare une nouvelle version du jeu
- `outils/signer.py` : signe l'APK. La clé n'est jamais déposée ici ; sans elle, on ne peut plus remplacer l'application installée

Augmenter `versionCode` dans `app/build.gradle` seulement si l'application Android change.

Cartes : Natural Earth (domaine public). three.js r170 : licence MIT. Police Barlow Semi Condensed : licence SIL Open Font, voir `licences/`.
