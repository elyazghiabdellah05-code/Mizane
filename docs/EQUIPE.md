# Équipe et suivi du projet — Mizane

**Établissement** : EMSI — Campus Casa Anfa · **Classe** : 4IIRA G1 · **Année** : 2026-2027
**Module** : Développement mobile (React Native) · **Encadrante** : Mme Fatima Zahra Fagroud
**Dépôt GitHub (privé)** : https://github.com/elyazghiabdellah05-code/Mizane
**Projet Expo** : organisation `abdo05s-team` (projet `mizane`)

## Membres

| Membre | GitHub | Expo | Rôle | Responsabilités principales |
|---|---|---|---|---|
| Abdellah El Yazghi | elyazghiabdellah05-code | abdo05 | Chef de groupe | Coordination, navigation, authentification, Profil, export et sauvegarde des données, documentation |
| Achraf Nasser-eddine | achrafnassereddine | buggyeater | Développeur | Scan, fiche produit, création de produit, API Open Food Facts, catalogue hors ligne, intégration continue |
| Bilal Dafir | bilaldafir | bilaldafir | Développeur | Aujourd'hui, Historique, modification d'un repas, tests, exercices et bilan du jour, vue Analytics (Chart.js) |

> Les responsabilités ci-dessus sont la répartition prévue. Modifiez-la si, dans les faits, quelqu'un a travaillé sur autre chose : la fiche doit refléter ce qui a vraiment été fait.

## Fiche de tâches par étudiant

Consigne du cours : chaque membre doit pouvoir expliquer tout le code qu'il présente. Colonne « Commits » : à remplir avec `git log --author="nom" --oneline`.

### Abdellah El Yazghi
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Navigation (stack + onglets) | `src/navigation/RootNavigator.js` | | |
| Authentification (inscription, connexion, session, verrouillage) | `src/context/AuthContext.js`, `src/screens/LoginScreen.js`, `RegisterScreen.js` | | |
| Introduction | `src/screens/IntroScreen.js` | | |
| Profil (objectifs, rappels, suppression du compte) | `src/screens/ProfileScreen.js`, `src/components/profile/*` | | |
| Sauvegarde et restauration JSON | `src/utils/backup.js`, `src/components/profile/RestoreModal.js`, `DataSection.js` | 22/12/2026 | |
| Graphique des macros par jour | `src/utils/macroChart.js`, `src/components/MacroChart.js` | 22/12/2026 | |
| Export PDF du profil et des repas | `src/utils/pdfReport.js`, `src/components/profile/PdfExportModal.js` | 22/12/2026 | |
| Écran À propos | `src/components/profile/AboutModal.js`, `src/constants/about.js` | 22/12/2026 | |
| Copie d'un jour entier | `src/utils/copyMeals.js`, `src/components/today/CopyDayModal.js` | 22/12/2026 | |
| Réparation de `main` après l'écrasement de la PR n°6 (PR n°10) | 24 fichiers (voir la PR) | 23/12/2026 | |
| Configuration EAS / Expo, SECURITY.md, documentation | `eas.json`, `app.json`, `SECURITY.md`, `README.md`, `docs/*` | | |

### Achraf Nasser-eddine
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Scan (caméra, saisie manuelle, recherche, favoris et récents) | `src/screens/ScanScreen.js`, `src/components/scan/*` | | |
| Fiche produit | `src/screens/ProductDetailScreen.js` | | |
| Création / modification de produit | `src/screens/CreateProductScreen.js` | | |
| Service API et file d'attente hors ligne | `src/services/openFoodFacts.js`, `src/hooks/useProductLookup.js`, `useQueueSync.js` | | |
| Correctif du scan (remise à zéro de la portion) | branche `feat/achraf-…` (PR n°1) | 21/12/2026 | |
| Catalogue hors ligne (base suisse V7.1, plats marocains, Ciqual / TMCA), portions, recherche | `src/data/*`, `src/utils/portions.js`, `src/hooks/useProductLookup.js` | 22/12/2026 | |
| Barre « Terminé » du clavier, suppression par glissement avec confirmation | `src/components/KeyboardDoneBar.js`, `MealRow.js` | 22/12/2026 | |
| Intégration continue, version 1.1.0, outils (`check-imports`) | `.github/workflows/ci.yml`, `scripts/check-imports.js`, `app.json` | 22/12/2026 | |

### Bilal Dafir
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Écran Aujourd'hui | `src/screens/TodayScreen.js`, `src/components/today/*` | | |
| Historique (7 / 28 jours, graphiques, poids) | `src/screens/HistoryScreen.js` | | |
| Modifier le repas | `src/screens/EditMealScreen.js` | | |
| Tests automatisés | `__tests__/*` | | |
| Ajout rapide avec macros, corps 3D, graphiques Chart.js | `src/components/today/QuickAddModal.js`, `BodyImpact3D.js`, `src/components/history/*` | 22/12/2026 | |
| Exercices (catalogue, durée, calories brûlées) | `src/screens/ExercisesScreen.js`, `src/services/exercisesApi.js` | 23/12/2026 | |
| Bilan du jour | `src/components/today/DailyBalanceCard.js`, `src/utils/dailyBalance.js` | 23/12/2026 | |
| Onglet Historique Classique / Advanced | `src/screens/HistoryTabScreen.js`, `src/utils/analytics.js` | 23/12/2026 | |
| Mise à jour du README (PR n°11, premier cycle complet branche → PR → fusion) | `README.md` | 23/12/2026 | |

### Travaux fusionnés par pull request
Dates et auteurs de fusion d'après l'historique Git de `main`. La PR n°5 ne figure pas parmi les fusions : à vérifier sur GitHub (probablement fermée sans fusion).

| PR | Contenu | Fusionnée par | Date |
|---|---|---|---|
| n°1 | Correctif du scan : remise à zéro de la portion | Achraf | 22/12/2026 |
| n°2 | Validation uniforme, retours haptiques, clavier | Achraf | 22/12/2026 |
| n°3 | Accessibilité : attributs d'autofill (mots de passe, champs) | Achraf | 22/12/2026 |
| n°4 | Données nutritionnelles hors ligne (CIQUAL / TMCA), correctifs du clavier | Achraf | 22/12/2026 |
| n°6 | Catalogues hors ligne (base suisse, plats marocains), portions, barre clavier, suppression par glissement, ajout rapide avec macros, corps 3D et graphiques ; version 1.1.0 | Abdellah (code d'Achraf, avec le travail de Bilal) | 22/12/2026 |
| n°7 | Intégration continue (tests et vérification des imports sur chaque PR) | Achraf | 22/12/2026 |
| n°8 | Nettoyage natif : correctifs `expo-doctor`, permissions Android, `ios.buildNumber` | Abdellah (code d'Achraf) | 23/12/2026 |
| n°9 | Documentation et outils : comptes du catalogue, scripts npm, import Ciqual | Achraf | 22/12/2026 |
| n°10 | **Réparation de `main`** : le commit `ef8ed6e` (poussé directement sur `main` depuis une copie du projet sans Git) avait écrasé la PR n°6 ; la réparation la restaure et conserve les exercices et le bilan du jour | Abdellah | 23/12/2026 |
| n°11 | Mise à jour du README | Bilal | 23/12/2026 |

Leçon retenue : un push direct sur `main` depuis une copie qui n'était pas à jour a supprimé du travail pendant plusieurs heures. D'où la règle « une branche, une pull request, jamais de push direct ».

### Nombre de commits par personne
Résultat de `git shortlog -sn --all` le 23/12/2026 (fusions comprises) : **44 commits** au total.

| Personne | Commits |
|---|---|
| Abdellah El Yazghi | 20 |
| Achraf (deux identités Git : « Achraf » 14 et « Achraf Nasser-eddine » 6) | 20 |
| Bilal Dafir (`bilaldafir`) | 4 |

Pour remplir la colonne « Commits » des tableaux ci-dessus : `git log --author="nom" --oneline`.

## Journal des réunions

Le détail de chaque réunion est dans `docs/REUNIONS.md`. Résumé :

| N° | Date | Présents | Décisions | Actions (qui / quoi / pour quand) |
|---|---|---|---|---|
| 1 | 21/12/2026 | Abdellah, Achraf, Bilal | Choix du nom Mizane, du thème « Papier vert » et des écrans ; création du dépôt GitHub | Chacun accepte l'invitation GitHub et clone le dépôt |
| 2 | | | | |
| 3 | | | | |

> Vérifiez la date et le contenu de la réunion n°1 : ils doivent correspondre à ce qui s'est réellement passé.

## Règles de travail Git

- une branche par fonctionnalité (`feat/…`, `fix/…`) ;
- on ne pousse pas directement sur `main` : pull request, relue puis fusionnée ;
- toujours `git pull` avant de pousser (sinon le push est refusé) ;
- messages de commit clairs, au format `feat(zone): description` ou `fix(zone): description` ;
- l'e-mail `git config` doit être celui du compte GitHub, pour que les commits apparaissent sous le bon profil.

Commandes utiles pour la fiche : `git shortlog -sn --all` (nombre de commits par personne) et `git log --author="nom" --oneline`.