# AutoCare

Application mobile de suivi des dépenses et de planification des entretiens automobiles. La phase 4 simplifie la saisie et la lecture du tableau de bord.

## Tableau de bord et carnet

Le thème sombre est commun aux formulaires, à la navigation et aux cartes. L’orange met en évidence les actions et les sélections. Les états d’entretien associent un libellé à une couleur. Le graphique distingue le carburant en bleu et les entretiens en orange.

- **Accueil** présente le compteur, la moyenne en km/j et les dépenses du mois. Toucher le modèle ouvre sa fiche. Les trois boutons permettent d’ajouter un kilométrage, un plein ou un entretien.
- **Prochains rappels** montre l’entretien prioritaire et la prochaine échéance administrative. Les échéances déjà expirées restent signalées. Toucher **Entretiens** pour consulter les autres prévisions.
- **Activités récentes → Voir tout** ouvre directement l’historique du véhicule. Choisir **Pleins** pour retrouver la consommation. Le filtre **Relevés** concerne les saisies manuelles.
- **Entretien** propose quatre icônes. Sélectionner l’opération, vérifier le véhicule et la date, puis renseigner le kilométrage et le coût.

Pour la soutenance, expliquer que les cartes reçoivent leurs valeurs par les props. La fonction pure `vehicleActivities` retire les relevés associés aux pleins par leur identifiant commun, puis trie les activités. L’accueil en affiche trois. Le carnet utilise la même fonction avec un filtre local géré par `useState`. Les barres de progression utilisent la largeur d’une View et les icônes proviennent de la bibliothèque Expo existante.

## Parcours et choix d’interface

| Onglet | Question principale | Action |
| --- | --- | --- |
| Accueil | Que faut-il faire sur cette voiture ? | Changer de véhicule, saisir un relevé, un plein ou un entretien, consulter les prochaines dates et le montant du mois. |
| Garage | Quelle voiture demande mon attention ? | Comparer les états, rechercher une plaque, ouvrir une fiche et gérer ses échéances. |
| Statistiques | Où va mon budget ? | Comparer six mois, toucher un mois pour le détail ou ouvrir l’historique complet. |
| Profil | Les rappels sont-ils activés ? | Gérer les notifications de cet appareil et se déconnecter. |

Le tableau de bord et le journal de carburant de [Fuelio](https://www.fuel.io/en-US/features/) ainsi que les fonctions de suivi et de rappels de [Drivvo](https://www.drivvo.com/fr/pricing/) ont servi de repères. AutoCare regroupe les trois saisies fréquentes dans la même rangée. Le détail des calculs reste dans **Entretiens et suivi**. Les icônes sont accompagnées de texte et les états restent lisibles sans distinguer les couleurs.

### Démonstration en soutenance

1. Ajouter deux véhicules, idéalement du même modèle avec deux plaques différentes. Dans **Accueil**, toucher **Changer**. La sélection est mémorisée. Le filtre des statistiques est indépendant.
2. Toucher **Plein**. Montrer le modèle et la plaque, puis enregistrer un plein avec le compteur actuel ou supérieur. Le composant `QuickActions` passe seulement `vehicleId` et `mode` à la pile de navigation. Le formulaire retrouve la voiture dans Redux et appelle `saveTracking`. Après la transaction Firestore, Redux recharge les données et React réaffiche les montants.
3. Toucher **Dépenses du mois**. Comparer le total et les lignes. Ouvrir **Statistiques**, sélectionner la même plaque et le même mois. Les deux chemins ouvrent `ExpenseHistoryScreen`. La fonction `filterExpenses` combine véhicule, période et type. Les barres utilisent la même échelle, calculée à partir du mois le plus coûteux.
4. Pour une voiture saisie librement avec un compteur supérieur à 10 000 km, saisir une vidange réalisée 9 500 km auparavant. Avec la règle de démonstration de 10 000 km et une date récente, le garage indique « Bientôt ». Ajouter 500 km au compteur le jour suivant le dernier relevé ou à une autre date autorisée. Vérifier « À faire » sur l’accueil et dans le garage.
5. Expliquer que `maintenancePlan` classe les prévisions par urgence, date, puis distance restante. Le résumé montre la première opération connue. La fiche affiche toutes les règles, y compris celles sans historique. L’application ne peut pas certifier l’état mécanique du véhicule.

Les composants `VehiclePicker` et `ChoiceGroup` illustrent deux cas simples. Une liste de voitures variable utilise une fenêtre et une FlatList. Quatre choix fixes tiennent directement dans le formulaire. Les préférences locales de présentation restent dans React, les données partagées dans Redux. Le garage charge le suivi des voitures affichées et réutilise ensuite les résultats de Redux. Le premier chargement peut donc nécessiter plusieurs lectures Firestore par véhicule.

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
- `vehicles` stocke aussi l’estimation hebdomadaire et les intervalles personnalisés. `mileageLogs` contient les compteurs datés. `expenses` contient les entretiens et les pleins. Les deux types partagent la date, le kilométrage et le montant en DH. Un plein ajoute le volume en litres et l’état du réservoir. Chaque document de suivi référence le véhicule et son propriétaire.
- `recordMileage` enregistre la date et met à jour le compteur dans une transaction. Les règles vérifient ensemble les deux écritures. Le retrait d’un véhicule du garage l’archive et préserve son historique.
- `dailyDistance` utilise les jours réellement écoulés entre le premier et le dernier des cinq jours de relevés les plus récents. Lorsque plusieurs compteurs ont été saisis le même jour, le calcul retient le kilométrage le plus élevé. Avant deux dates distinctes, l’estimation hebdomadaire est divisée par sept. Les véhicules existants gardent leur compteur comme point de départ.
- `predictMaintenance` compare la date projetée du seuil kilométrique et la date limite en mois. En cas de distance quotidienne nulle, la date civile peut toujours servir. Un entretien sans historique s’affiche avec l’état « Historique manquant ». Les intervalles du catalogue sont des valeurs de démonstration.
- `recordFuel` enregistre le plein, le relevé et le compteur dans une transaction. Comme pour les relevés, la date ne peut pas précéder la dernière date enregistrée. La consommation divise les litres des pleins intermédiaires et du plein complet final par les kilomètres séparant les deux pleins complets, puis multiplie par 100.
- `deadlines` contient les échéances par véhicule. Les dates et délais sont dans Firestore, la préférence de rappel et la programmation sont locales à l’appareil. Dans **Profil**, activez les rappels et accordez la permission de notification. AutoCare programme un rappel de kilométrage chaque dimanche à 18 h et les échéances à 9 h au jour demandé. Si le jour demandé est passé, la date d’expiration sert de dernier créneau quand elle est encore à venir. La déconnexion retire les rappels de l’appareil.

## Vérifier l’application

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

Pour tester uniquement le classement et les filtres, exécutez `node --test scripts/dashboard.test.js` sans émulateur.

Les tests avec émulateurs valident aussi les écritures atomiques du compteur et des pleins, les prévisions, le calcul de consommation, les totaux mensuels, les échéances et l’isolation entre comptes.

Pour utiliser l’application avec ces émulateurs, définissez `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` à `10.0.2.2` sur l’émulateur Android ou à l’adresse IP locale du PC sur un téléphone physique, puis relancez Expo. Avec le téléphone, autorisez l’accès local aux ports **8080** et **9099** sur le réseau privé si le pare-feu l’exige. Laissez cette variable vide pour utiliser le projet Firebase de l’équipe.

### Scénario sur appareil

1. S’inscrire, ouvrir les quatre onglets et vérifier la validation des champs en envoyant un formulaire incomplet.
2. Ajouter un modèle du catalogue et un modèle saisi librement, rechercher par modèle ou immatriculation, puis ouvrir et modifier les véhicules.
3. Choisir le véhicule actif dans sa fiche, revenir à l’accueil et vérifier son kilométrage. Fermer puis rouvrir Expo Go pour vérifier la session et la sélection.
4. Tenter de charger le catalogue en mode avion, rétablir la connexion et utiliser **Réessayer**.
5. Annuler puis confirmer **Retirer du garage**. Vérifier que les dépenses restent visibles dans l’historique global. Se déconnecter et vérifier que le bouton Retour ne réouvre pas le garage.

### Scénario de suivi

Les règles Firestore sont identiques à celles de la phase 3. Si elles sont déjà publiées, aucune migration supplémentaire n’est nécessaire.

1. Depuis une fiche du Garage, ouvrir **Entretiens et suivi → Intervalles et estimation**. Saisir une estimation hebdomadaire et vérifier la moyenne estimée.
2. Ajouter deux relevés espacés de 14 jours avec un écart de 140 km. Vérifier que la moyenne passe à 10 km/jour, puis essayer un autre kilométrage à la même date ou un compteur inférieur.
3. Enregistrer une vidange avec son coût. Personnaliser ses intervalles en kilomètres et en mois et vérifier la première échéance. Répéter avec une intervention ancienne pour voir le statut « À faire ».
4. Revenir à l’accueil et vérifier que le compteur et les prévisions du véhicule actif correspondent à sa fiche.

### Scénario carburant et échéances

1. Enregistrer un plein complet, puis un plein partiel de 10 L et un nouveau plein complet de 25 L, avec 500 km entre les deux pleins complets. Le suivi doit afficher 7 L/100 km.
2. Ouvrir **Statistiques**, sélectionner un mois sur le graphique et filtrer l’historique par véhicule et par type. Comparer les montants avec le total de l’accueil pour le véhicule sélectionné.
3. Ajouter une échéance dans la fiche du véhicule. Vérifier qu’elle apparaît dans sa liste et dans l’accueil. La modifier puis la supprimer.
4. Sur un téléphone, activer les rappels dans **Profil**. Pour vérifier la réception, créer une échéance dont le rappel est prévu le lendemain à 9 h et vérifier la notification, puis la désactiver depuis le profil. La livraison dépend des permissions et des réglages du téléphone.
