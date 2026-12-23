# Mizane — Votre balance nutritionnelle au quotidien

Application mobile (React Native / Expo) de suivi nutritionnel et sportif : on scanne le code-barres d'un produit, Mizane récupère ses valeurs nutritionnelles via **Open Food Facts**, et on l'ajoute à son journal du jour. On peut aussi enregistrer ses séances d'exercice et voir son **bilan du jour** (calories consommées − brûlées). Le journal est stocké sur le téléphone : **il fonctionne même sans connexion** (hors catalogue en ligne et exercices).

Version actuelle : **1.1.0** · 18 suites de tests, 85 tests.

Projet du cours de développement mobile (React Native).

## Fonctionnalités

- Compte local (inscription, connexion, mot de passe salé + haché, verrouillage après 5 échecs, suppression du compte)
- Introduction en 3 pages (une seule fois, revoir depuis le Profil)
- **Aujourd'hui** : calories et macros du jour, repas par section (petit-déjeuner, déjeuner, dîner, collation), eau, ajout rapide (nom, calories, macros facultatives), combos, navigation entre les jours, **copie d'un jour entier** vers le jour affiché, suppression d'un repas par glissement avec confirmation, **vue 3D du corps** (couches peau / nerfs / muscles / organes / os) colorée selon l'avancement des objectifs
- **Bilan du jour** : carte récapitulative (calories consommées, brûlées, nettes, restantes, macros) sur l'écran Aujourd'hui, avec la section **Exercice** des séances du jour
- **Scan** : code-barres (caméra + lampe), saisie manuelle, recherche par nom, favoris et récents
- **Catalogue hors ligne** : recherche dans des tables locales (base suisse V7.1 : 1 216 entrées, 55 plats marocains ; Ciqual et TMCA prêts pour import ultérieur), tolérante aux accents et aux variantes d'écriture, avec portions usuelles (verre, cuillère, part…)
- **Fiche produit** : Nutri-Score, valeurs pour 100 g / par portion, ingrédients, portion, type de repas, impact sur la journée
- **Création de produit** personnel (stocké localement)
- **Exercices** : onglet dédié, catalogue d'exercices (API REST *free-exercise-db*) avec recherche, filtre par muscle, images, durée de la séance et **estimation des calories brûlées** (formule MET × poids × durée) ; la séance est enregistrée localement et ajoutée au bilan du jour
- **Historique** (deux vues via le sélecteur *Classique / Advanced*) : vue Classique avec 7 / 28 jours, carte de chaleur, poids et objectif, aliments les plus fréquents, répartition des macros, **graphique des macros par jour** (barres empilées protéines / glucides / lipides) ; vue Advanced avec graphiques **Chart.js**
- **Profil** : objectifs (calculateur Mifflin-St Jeor), rappels locaux, thème clair/sombre, données de démonstration
- **À propos** : version, équipe, encadrante, licence Open Food Facts (ODbL), points de confidentialité
- **Export et sauvegarde** : export CSV, **export PDF** du profil et des repas (7 jours, 30 jours ou tout), **sauvegarde / restauration JSON** des données
- File d'attente hors-ligne : un code scanné sans réseau est récupéré automatiquement au retour de la connexion

## Technologies imposées par le cours

React Native, JavaScript, Git/GitHub, React Navigation (stack + tabs), gestion d'état (Context API + `useReducer`), API REST (Open Food Facts, free-exercise-db), composants fonctionnels, stockage local (AsyncStorage + SecureStore), authentification, gestion des erreurs.

## Lancer le projet

Prérequis : Node.js 20+ et l'application **Expo Go** sur le téléphone (ou un émulateur).

```bash
npm install
npx expo start
```

Scanner le QR code avec Expo Go. Au besoin : `npx expo start --tunnel`.

Autres scripts utiles :

| Commande | Rôle |
|---|---|
| `npm run check:imports` | vérifie que tous les modules importés sont déclarés dans `package.json` |
| `npm run chartjs:generate` | régénère la source Chart.js embarquée pour la vue Advanced |
| `npx expo start --web` | lance la version web |

> Les rappels (notifications) sont limités dans Expo Go sur Android ; ils fonctionnent dans un build de développement ou un APK.

## Tests

```bash
npm test
```

85 tests automatisés (18 suites) : validation, authentification, calculs nutritionnels, API, sauvegarde, graphique des macros, rapport PDF, écran À propos, copie de repas, catalogue hors ligne, portions, recherche produit, état global, export CSV, micronutriments et série de jours, couleurs de la vue 3D.

Une vérification automatique (GitHub Actions, `.github/workflows/ci.yml`) lance `npm test` et `check:imports` à chaque pull request vers `main`.

## Générer un APK (EAS Build)

```bash
npm install -g eas-cli
eas login
eas init            # crée votre propre projet EAS (obligatoire après renommage)
eas build -p android --profile preview
```

Les modules natifs (vue 3D, caméra, notifications) nécessitent un build EAS (APK) pour la version 1.1.0 ; Expo Go ne permet pas de tout tester.

## Structure

```
App.js                      point d'entrée (providers)
src/navigation/             React Navigation (Auth / Tabs / Scan / modales)
src/screens/                écrans
src/components/             composants réutilisables (today/, scan/, profile/…)
src/context/                Auth, Nutrition (reducer), Thème
src/services/               Open Food Facts, API exercices, notifications
src/hooks/                  useProductLookup, useQueueSync
src/utils/                  validation, calculs nutritionnels, bilan du jour (dailyBalance), alertes (alert), analyses (analytics), sauvegarde (backup), graphique (macroChart), rapport PDF (pdfReport), copie de repas (copyMeals)
src/storage/                clés de stockage, stockage sécurisé
__tests__/                  tests Jest
docs/                       documentation (technique, utilisateur, tests, équipe)
scripts/                    outils (build 3D, Chart.js, vérification des imports, import Ciqual)
```

## Travailler en équipe (Git)

Règle d'équipe : **jamais de push direct sur `main`**.

```bash
git switch main && git pull
git switch -c feat/nom-de-la-fonction
# ... coder ...
npm test
git add -A && git commit -m "feat: description courte"
git push -u origin feat/nom-de-la-fonction
# puis ouvrir une pull request vers main sur GitHub
```

Travailler uniquement dans le dossier cloné du dépôt, et faire `git pull` avant de commencer.

## Équipe

Voir `docs/EQUIPE.md` pour la répartition des tâches et le journal des réunions (à compléter par le groupe).

Données produits : © Open Food Facts contributors, licence ODbL.