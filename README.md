# La guerre de 1870

Jeu de stratégie en temps réel sur la guerre franco-prussienne de 1870 : neuf grandes batailles et dix-sept missions, de Sarrebruck à Buzenval, au doigt ou à la souris.

## Contenu

- `jeu/` : le jeu, en HTML, CSS et JavaScript, sans dépendance à installer
- `app/` : l'application Android, qui affiche le jeu en plein écran et sans Internet
- `android/polices/` : les polices intégrées à l'application
- `outils/` : les scripts qui ont servi à peindre la carte de France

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

À chaque nouvelle version, augmenter `versionCode` et `versionName` dans `app/build.gradle`.

## Images et polices

Les images viennent surtout de Wikimedia Commons. Auteurs et licences sont indiqués dans `jeu/images.js` et `jeu/tableaux.js` ; certaines sont sous licence CC BY ou CC BY-SA. Les polices Abril Fatface, Archivo et Old Standard TT sont sous licence SIL Open Font License.
