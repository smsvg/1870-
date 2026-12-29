# La guerre de 1870

Jeu de stratégie en temps réel sur la guerre franco-prussienne de 1870 : neuf grandes batailles et dix-sept missions, de Sarrebruck à Buzenval, au doigt ou à la souris.

## Contenu

- `jeu/` : le jeu, en HTML, CSS et JavaScript, sans dépendance à installer
- `app/` : l'application Android, qui affiche le jeu en plein écran, jouable sans Internet
- `android/polices/` : les polices intégrées à l'application
- `mise-a-jour.json` : la version du jeu et l'empreinte de chaque fichier, lues par l'application
- `outils/` : `publier.py`, qui prépare une nouvelle version, et les scripts qui ont servi à peindre la carte de France

## Jouer dans un navigateur

```sh
python3 -m http.server -d jeu
```

Puis ouvrir <http://localhost:8000>.

## Compiler l'APK

Il faut Java 17 ou plus récent et le SDK Android 36, indiqué par `ANDROID_HOME` ou par `sdk.dir` dans `local.properties`.

```sh
./gradlew assembleDebug      # APK d'essai : app/build/outputs/apk/debug/
./gradlew assembleRelease    # APK final : app/build/outputs/apk/release/
```

L'APK final est signé si un fichier `signature.properties` existe à la racine, avec `storeFile`, `storePassword`, `keyAlias` et `keyPassword`. Ce fichier et la clé ne doivent jamais être déposés ici.

Les tests de la mise à jour se lancent avec `./gradlew testReleaseUnitTest`.

## Publier une nouvelle version du jeu

L'application cherche une nouvelle version sur la branche `main` à l'ouverture, puis au plus une fois par heure. Elle ne télécharge que les fichiers modifiés et garde les parties enregistrées. Il n'y a pas d'APK à réinstaller.

1. Modifier le jeu dans `jeu/`.
2. Lancer `python3 outils/publier.py 1.3`, avec le nom de la nouvelle version.
3. Pousser `jeu/` et `mise-a-jour.json` ensemble sur `main`. **Tout ce qui est poussé avec un nouveau `mise-a-jour.json` arrive chez les joueurs.**

Un nouvel APK n'est nécessaire que si `app/` change. Dans ce cas, augmenter `versionCode` et `versionName` dans `app/build.gradle` et publier l'APK dans les *Releases* du dépôt. Si le jeu a besoin de cet APK, indiquer son `versionCode` dans le champ `application` de `mise-a-jour.json` : les anciennes applications proposeront alors de le télécharger.

## Images et polices

Les images viennent surtout de Wikimedia Commons. Auteurs et licences sont indiqués dans `jeu/images.js` et `jeu/tableaux.js` ; certaines sont sous licence CC BY ou CC BY-SA. Les polices Abril Fatface, Archivo et Old Standard TT sont sous licence SIL Open Font License.
