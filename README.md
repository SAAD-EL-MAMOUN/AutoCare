# AutoCare

Application mobile de suivi des dépenses et de planification des entretiens automobiles. La phase 1 permet de créer un compte, de gérer ses véhicules et de sélectionner le véhicule affiché à l’accueil.

## Installation sous Windows 11

Installez **Node.js 24 LTS** et **Expo Go** sur votre téléphone. Ouvrez PowerShell dans le dossier `AutoCare`.

```powershell
npm.cmd ci
```

Si votre fichier `.env` existe, conservez-le. Sur un nouveau poste, copiez le modèle et renseignez les six valeurs de la section **Paramètres du projet → Vos applications → Application Web → Configuration du SDK**.

```powershell
Copy-Item .env.example .env
```

Dans Firebase, activez **Authentication → E-mail/Mot de passe** et créez la base Firestore Standard `(default)` en mode Production. Si le projet et la base existent déjà, utilisez ceux de l’équipe.

## Publier les règles et importer le catalogue

Cette étape est à effectuer une fois par projet, avec un compte autorisé. Remplacez `ID_DU_PROJET` par le champ `projectId` de la configuration Web. Vérifiez la cible avant de publier les règles.

```powershell
$firebaseProject = 'ID_DU_PROJET'
npx.cmd --yes firebase-tools@16.0.1 login
npx.cmd --yes firebase-tools@16.0.1 deploy --only firestore:rules --project $firebaseProject
```

Pour l’import administrateur, installez la [Google Cloud CLI](https://docs.cloud.google.com/sdk/docs/install) et authentifiez-vous localement. Le script réutilise les mêmes identifiants de documents à chaque exécution.

```powershell
gcloud.cmd auth application-default login
gcloud.cmd auth application-default set-quota-project $firebaseProject
npm.cmd run seed:catalog -- --project $firebaseProject
```

Les fichiers `.env` et `sdkConfig.txt` sont ignorés par Git. Le script d’import utilise les identifiants locaux de Google Cloud. Les utilisateurs de l’application n’ont qu’un accès en lecture au catalogue.

### Lancer sur un téléphone

```powershell
npm.cmd start
```

Scannez le QR code dans Expo Go sur Android ou avec l’appareil photo sur iOS. Connectez le téléphone et le PC au même réseau. Sur iOS, connectez-vous au même compte Expo sur le téléphone et dans la CLI si Expo Go le demande. Pour un émulateur Android déjà configuré, utilisez `npm.cmd run android`.

## Architecture et données

- `App.js` fournit le store Redux et les zones sûres. `src/navigation` monte les écrans publics ou privés à partir de la session Firebase et passe l’identifiant du véhicule aux écrans secondaires.
- `src/screens` contient les écrans et `src/components` les éléments réutilisables. `src/utils` valide et formate les données.
- `src/store` coordonne les appels asynchrones, les erreurs et la remise à zéro des données au changement de compte. `src/services` regroupe les accès Firebase, Axios et AsyncStorage.
- `watchSession` observe Firebase Auth et `ensureProfile` crée le document `users/{uid}` s’il manque. AsyncStorage conserve la session et mémorise le véhicule actif par compte.
- `listVehicles` filtre la collection `vehicles` par `ownerUid`. `listCarModels` utilise Axios pour interroger la collection `carModels` via l’API REST Firestore avec le jeton de l’utilisateur.
- `vehicles` stocke le modèle, l’immatriculation, l’année et le kilométrage en km. `carModels` stocke aussi les intervalles d’entretien en km et en mois, qui sont des valeurs de démonstration. `mileageLogs`, `expenses` et `deadlines` seront ajoutées aux phases suivantes.

## Vérifier la phase 1

```powershell
npm.cmd run doctor
npx.cmd --no-install expo install --check
npx.cmd --no-install expo export --platform android
```

Pour les tests locaux, installez un **JDK 25 ou supérieur** et ouvrez deux terminaux dans `AutoCare`.

```powershell
# Terminal 1
npx.cmd --yes firebase-tools@16.0.1 emulators:start --only auth,firestore --project demo-autocare
```

```powershell
# Terminal 2
npm.cmd run test:emulators
```

Les tests valident les formulaires, la création de compte et la reconnexion, l’accès REST au catalogue, les opérations sur les véhicules et l’isolation de deux comptes.

Pour utiliser l’application avec ces émulateurs, définissez `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` à `10.0.2.2` sur l’émulateur Android ou à l’adresse IP locale du PC sur un téléphone physique, puis relancez Expo. Avec le téléphone, autorisez l’accès local aux ports **8080** et **9099** sur le réseau privé si le pare-feu l’exige. Laissez cette variable vide pour utiliser le projet Firebase de l’équipe.

### Scénario sur appareil

1. S’inscrire, ouvrir les quatre onglets et vérifier la validation des champs en envoyant un formulaire incomplet.
2. Ajouter un modèle du catalogue et un modèle saisi librement, rechercher par modèle ou immatriculation, puis ouvrir et modifier les véhicules.
3. Choisir le véhicule actif dans sa fiche, revenir à l’accueil et vérifier son kilométrage. Fermer puis rouvrir Expo Go pour vérifier la session et la sélection.
4. Tenter de charger le catalogue en mode avion, rétablir la connexion et utiliser **Réessayer**.
5. Annuler puis confirmer une suppression. Se déconnecter et vérifier que le bouton Retour ne réouvre pas le garage.
