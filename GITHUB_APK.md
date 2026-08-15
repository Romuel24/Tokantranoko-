# Construire Tokantranoko 1.0 en APK avec GitHub Actions

Cette version contient déjà `.github/workflows/build-apk.yml`.

## Ce que GitHub fait automatiquement

1. installe Node.js 22 ;
2. installe Java 21 ;
3. lance `npm install` ;
4. lance `npm run check` ;
5. lance `npm run build` ;
6. synchronise Capacitor Android ;
7. lance `./gradlew assembleDebug` ;
8. crée l'artifact `Tokantranoko-1.0-APK`.

Le fichier final est nommé `Tokantranoko-1.0.apk`.

## Depuis le téléphone

1. Crée un dépôt GitHub vide.
2. Envoie tout le contenu du dossier Tokantranoko à la racine du dépôt.
3. Ouvre l'onglet **Actions**.
4. Choisis **Build Tokantranoko APK**.
5. Appuie sur **Run workflow** si le workflow n'a pas déjà démarré après le push.
6. Attends que le workflow devienne vert.
7. Ouvre l'exécution terminée.
8. Dans **Artifacts**, télécharge **Tokantranoko-1.0-APK**.
9. Décompresse le fichier téléchargé pour obtenir `Tokantranoko-1.0.apk`.

## Important

Ce workflow produit un APK debug, adapté au test et à l'installation directe.
Pour Google Play, il faudra ensuite préparer une signature Release privée.
