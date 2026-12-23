# Documentation technique — Mizane

## 1. Pile technique

| Besoin | Choix |
|---|---|
| Framework | React Native 0.88 + Expo SDK 58, JavaScript, composants fonctionnels |
| Navigation | React Navigation 7 (native-stack + bottom-tabs) |
| État | Context API + `useReducer` (`NutritionContext`), `AuthContext`, `ThemeContext` |
| API REST | Open Food Facts (produit par code-barres, recherche par nom) ; *free-exercise-db* (catalogue d'exercices, JSON sur GitHub) |
| Stockage local | AsyncStorage (données par utilisateur), expo-secure-store (session) |
| Sécurité | expo-crypto : SHA-256 avec sel aléatoire par utilisateur |
| Caméra | expo-camera (codes EAN/UPC) |
| Réseau | NetInfo (détection hors-ligne, file d'attente) |
| Notifications | expo-notifications (rappels locaux quotidiens) |
| Graphiques | react-native-svg ; Chart.js (embarqué, dans une WebView sur mobile, `react-chartjs-2` sur le web) |
| Vue 3D | react-native-webview : scène three.js empaquetée (`body3d/scene.js` → `src/components/today/body3d/sceneSource.js`), version web dédiée (`Body3DViewer.web.js`) |
| PDF / partage | expo-print, expo-sharing |
| Tests | Jest + jest-expo + Testing Library |
| Intégration continue | GitHub Actions (`.github/workflows/ci.yml`) : `npm test` et `scripts/check-imports.js` sur chaque PR vers `main` |

## 2. Navigation

```
NavigationContainer
├─ (déconnecté) AuthStack : Intro (si jamais vue) → Login ⇄ Register
└─ (connecté)  RootStack
   ├─ Main (onglets : Aujourd'hui · Scan · Historique · Exercices · Profil)
   │   ├─ Scan = ScanStack : ScanMain → ProductDetail → CreateProduct
   │   └─ Historique = HistoryTabScreen : vue Classique (HistoryScreen) ou Advanced (Chart.js)
   ├─ EditMeal  (modale, param mealId)
   └─ Intro     (modale, replay depuis le Profil)
```

Paramètres : `Today {dateKey}`, `ScanMain {mealType}`, `ProductDetail {barcode, mealType}`, `CreateProduct {barcode, mealType, editBarcode}`, `EditMeal {mealId}`.

## 3. Données et stockage

| Clé | Contenu |
|---|---|
| `mizane:users` | comptes (id, nom, email, sel, hash) |
| `mizane:attempts` | échecs de connexion par email (verrouillage 5 min après 5 échecs) |
| `mizane:introSeen`, `mizane:lastEmail`, `mizane:themeMode` | préférences de l'appareil |
| `mizane.session` (SecureStore) | identifiant de l'utilisateur connecté |
| `@mizane_workouts` | séances d'exercice de **tous** les comptes de l'appareil (liste globale, filtrée par date) |
| `mizane:data:<userId>` | repas, produits en cache et personnels, favoris, combos, poids, objectifs, eau, rappels, file d'attente |

Chaque compte a son propre jeu de données (sauf les séances d'exercice, voir ci-dessus) ; supprimer un compte supprime son utilisateur, ses données, ses tentatives et sa session.

### Sauvegarde et restauration (`src/utils/backup.js`)
`buildBackup(state)` produit un JSON `{ app: 'mizane', version: 1, exportedAt, data }` avec objectifs, repas, produits, eau, favoris, poids, combos et objectif de poids. La file d'attente hors ligne, les rappels, les comptes et la session n'en font **pas** partie. `parseBackup(text)` valide tout (application, version, types, dates, valeurs), ignore les clés dangereuses (`__proto__`…) et renvoie soit des données propres, soit un message d'erreur en français ; une seule entrée invalide annule toute la restauration. L'action `RESTORE_BACKUP` du reducer remplace ensuite les données en conservant la file d'attente et les rappels du compte. Le partage utilise `Share` de React Native et la restauration un texte collé : aucune dépendance native ajoutée.

## 4. Authentification

- mot de passe ≥ 8 caractères, confirmation à l'inscription ;
- stockage : `SHA-256(sel + ":" + mot de passe)`, sel aléatoire (expo-crypto) ;
- migration automatique des anciens hachés sans sel à la prochaine connexion ;
- session conservée dans SecureStore, valide seulement si l'utilisateur existe encore ;
- pas de récupération de mot de passe (compte 100 % local) : l'application l'indique clairement.

> Limite assumée : un compte local n'est pas un compte serveur ; l'objectif est pédagogique (formulaire, validation, session, protection des données locales).

## 5. API Open Food Facts

`src/services/openFoodFacts.js` :
- `fetchProductByBarcode(code)` → `{ok, product}` ou `{ok:false, reason}` avec `NOT_FOUND`, `INCOMPLETE` (calories absentes), `NETWORK`, `TIMEOUT`, `HTTP xxx` ;
- `searchProductsByName(query)` : recherche rapide (Search-a-licious), repli sur l'ancienne recherche ;
- timeout et en-tête `User-Agent` explicite ;
- `mapProduct` normalise : nom, marque, image, portion, kcal/protéines/glucides/sucres/lipides/sel pour 100 g, Nutri-Score, ingrédients.

Hors-ligne : si le réseau est absent, le code est mis en file d'attente (`pendingLookups`) ; `useQueueSync` (monté une fois dans la navigation connectée) récupère les produits dès le retour de la connexion. Les produits déjà scannés restent consultables hors-ligne (cache).

## 6. Gestion des erreurs

- validation de tous les formulaires (`src/utils/validation.js`), messages en français sous les champs ;
- états d'erreur explicites dans la fiche produit (introuvable, incomplet, réseau, délai dépassé) avec action de secours (réessayer, créer le produit) ;
- stockage et notifications protégés par `try/catch` ;
- `ErrorBoundary` global ;
- confirmations avant les actions destructrices (suppression de compte, remplacement par les données de démo).

## 7. Calculs

### Graphique des macros (`src/utils/macroChart.js`, `src/components/MacroChart.js`)
`buildMacroBars(days, goal, area)` convertit les totaux journaliers en hauteurs de segments (protéines, glucides, lipides en grammes). L'échelle est le maximum entre la plus grosse journée et l'objectif total ; les valeurs absentes ou négatives valent 0. Le composant dessine les barres avec des `View` et donne une description textuelle pour l'accessibilité.

### Copie de repas (`src/utils/copyMeals.js`)
`copySourceDays` liste les jours (14 jours avant le jour affiché, jamais le jour lui-même ni le futur) qui contiennent des repas, du plus récent au plus ancien, avec le nombre d'aliments et les kcal. `copyMealsToDay` renvoie de nouveaux repas (nouveaux identifiants `copyday_<horodatage>_<n>`) placés sur le jour cible à l'heure d'origine ; les repas d'origine ne sont pas modifiés. L'écran *Aujourd'hui* ajoute les copies avec `addMeal(…, { silent: true })` puis affiche un seul message.

### Écran À propos (`src/components/profile/AboutModal.js`)
Les textes, noms et liens sont dans `src/constants/about.js` ; la version est lue dans `app.json`. Les liens s'ouvrent avec `Linking.openURL`.

### Rapport PDF (`src/utils/pdfReport.js`)
`buildReportHtml` construit une page HTML (profil, objectifs, poids, résumé, un tableau par jour) à partir des repas de la période (`selectMeals`, `groupByDay`). Tout texte venant des produits est passé par `escapeHtml`. `expo-print` convertit le HTML en PDF (`printToFileAsync`) et `expo-sharing` ouvre le partage.

Objectifs (Mifflin-St Jeor) : `BMR = 10·poids + 6,25·taille − 5·âge + 5 (homme) / −161 (femme)`, multiplié par le niveau d'activité, ajusté selon l'objectif (perte/maintien/prise), puis réparti en macros selon le plan choisi.

### Catalogue hors ligne (`src/data/offlineCatalog.js`)
Quatre tables locales JSON au format compact `[id, nom, kcal, protéines, glucides, lipides, sucres, sel, fibres]` : `swiss` (OSAV, base V 7.1, 1 216 entrées actives), `ma` (55 plats marocains, valeurs estimées), `ciqual` (Anses, Licence Ouverte 2.0) et `tmca` (Table marocaine de composition des aliments, HCP / FAO) ; `ciqual.json` et `tmca.json` sont actuellement des tableaux vides (`[]`) en attente d'import (1 271 entrées actives au total). Chaque identifiant porte un préfixe (`tmca:`, `ma:`, `ciqual:`, `swiss:`) qui permet de retrouver la source et son attribution. `normalizeSearchText` ignore accents, ligatures et apostrophes ; `scoreSearchText` classe d'abord les correspondances exactes puis par préfixe, gère les pluriels et bloque le bruit des sous-chaînes courtes ; des alias en darija et des variantes d'orthographe sont reconnus. `searchOfflineCatalog` impose une longueur minimale, une limite de résultats et accepte les mots dans le désordre ; on peut filtrer par source. Le script `scripts/import-ciqual.ps1` régénère la table Ciqual.

### Portions (`src/utils/portions.js`)
Propose des unités usuelles selon l'aliment (unités ménagères marocaines pour les plats `ma:*`, unités contextuelles pour les aliments génériques), met à l'échelle les valeurs nutritionnelles (`scaleNutriments`, fibres comprises quand elles existent) et les combos (`scaleComboItems`, `comboTotals`).

### Recherche de produit (`src/hooks/useProductLookup.js`)
La recherche suit l'ordre : cache et catalogue local d'abord (`resolveLocalLookup`), puis Open Food Facts (`resolveRemoteLookup`). Hors ligne ou en cas d'échec réseau, le code est mis en file d'attente ; un produit trouvé (même incomplet) est mis en cache, et « introuvable » est transmis tel quel.

### Vue 3D du corps (`src/components/today/BodyImpact3D.js`)
Sur l'écran Aujourd'hui, une silhouette 3D (WebView sur mobile, rendu dédié sur le web) a cinq couches affichables (peau, nerfs, muscles, organes, os). `getZoneColor(ratio, colors, isLimit)` colore chaque zone : vert à 85 % de l'objectif ou plus, orange de 45 % à 84 %, neutre en dessous de 45 %, rouge au-delà de 105 % pour une limite. On peut simuler un apport supplémentaire de protéines ou d'eau sans l'enregistrer. Si la 3D ne peut pas s'afficher, un repli en SVG prend le relais.

### Exercices (`src/screens/ExercisesScreen.js`, `src/services/exercisesApi.js`)
`fetchAllExercises()` télécharge une fois le fichier `exercises.json` de *free-exercise-db* et le garde en mémoire (`cachedExercises`) ; `getExerciseImageUrl(chemin)` construit l'URL d'une image. L'écran filtre en local par texte (nom ou matériel) et par muscle principal. En cas d'échec, l'erreur « Impossible de charger les exercices » est affichée. L'ajout d'une séance crée `{ id, date, name, category, primaryMuscles, equipment, durationMin, caloriesBurned }` et l'enregistre dans AsyncStorage sous `@mizane_workouts`.

### Bilan du jour (`src/utils/dailyBalance.js`, `src/components/today/DailyBalanceCard.js`)
`estimateBurnedCalories({ durationMin, weightKg, met })` = `MET × poids × durée en heures`, arrondi ; les valeurs MET par catégorie sont dans `EXERCISE_METS` (force 5, cardio 8, boxe 9, marche 3,5, étirements 2,5, valeur 5 par défaut). `computeDailyBalance({ meals, workouts, calorieGoal })` renvoie les calories consommées, brûlées, nettes (consommées − brûlées), restantes, les macros et un état : *déficit* si il reste plus de 150 kcal, *surplus* si on dépasse de plus de 150 kcal, sinon *objectif atteint*. L'écran *Aujourd'hui* charge les séances du jour affiché à chaque retour sur l'écran.

### Vue Analytics (`src/utils/analytics.js`, `src/components/history/*`)
`buildAnalytics` prépare les séries (jours, libellés, poids, moyenne) à partir des repas et du journal de poids ; `calorieChart`, `macroStackChart` et `weightChart` produisent des configurations Chart.js en JSON pur, sans fonction, envoyées telles quelles à Chart.js. Sur mobile, `ChartCanvas` les affiche dans une WebView dont la page HTML embarque la bibliothèque (`chartJsSource.js`, générée par `npm run chartjs:generate`) : aucun réseau n'est nécessaire, et un tableau (`ChartTable`) prend le relais en cas d'échec. Sur le web, `ChartCanvas.web.js` utilise `react-chartjs-2`.

### Alertes (`src/utils/alert.js`)
`showAlert(titre, message, boutons)` appelle `Alert.alert` sur mobile ; sur le web, où `Alert.alert` ne fait rien, il utilise `window.alert` et `window.confirm`.

### Limites connues
- Les séances d'exercice sont stockées sous une clé unique, commune à tous les comptes de l'appareil, et ne sont pas incluses dans la sauvegarde JSON, l'export CSV ni le PDF.
- Le catalogue d'exercices demande une connexion internet ; il n'a pas de test automatisé, de même que `dailyBalance`.
- `ExercisesScreen.js` utilise `Alert.alert` directement (muet sur le web).

## 8. Thème

« Papier vert » : crème `#F4F1E8`, encre `#1B2A22`, vert `#2F6B4F`, orange réservé au scan, rouge brique réservé aux dépassements ; mode sombre équivalent. Titres en serif système (Georgia / serif). Contrastes texte ≥ 4,5:1.
