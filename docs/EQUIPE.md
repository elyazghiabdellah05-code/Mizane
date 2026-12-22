# Équipe et suivi du projet — Mizane

**Établissement** : EMSI — Campus Casa Anfa · **Classe** : 4IIRA G1 · **Année** : 2026-2027
**Module** : Développement mobile (React Native) · **Encadrante** : Mme Fatima Zahra Fagroud
**Dépôt GitHub (privé)** : https://github.com/elyazghiabdellah05-code/Mizane
**Projet Expo** : organisation `abdo05s-team` (projet `mizane`)

## Membres

| Membre | GitHub | Expo | Rôle | Responsabilités principales |
|---|---|---|---|---|
| Abdellah El Yazghi | elyazghiabdellah05-code | abdo05 | Chef de groupe | Coordination, navigation, authentification, Profil, export et sauvegarde des données, documentation |
| Achraf Nasser-eddine | achrafnassereddine | buggyeater | Développeur | Scan, fiche produit, création de produit, API Open Food Facts |
| Bilal Dafir | bilaldafir | bilaldafir | Développeur | Aujourd'hui, Historique, modification d'un repas, tests |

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
| Configuration EAS / Expo, SECURITY.md, documentation | `eas.json`, `app.json`, `SECURITY.md`, `README.md`, `docs/*` | | |

### Achraf Nasser-eddine
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Scan (caméra, saisie manuelle, recherche, favoris et récents) | `src/screens/ScanScreen.js`, `src/components/scan/*` | | |
| Fiche produit | `src/screens/ProductDetailScreen.js` | | |
| Création / modification de produit | `src/screens/CreateProductScreen.js` | | |
| Service API et file d'attente hors ligne | `src/services/openFoodFacts.js`, `src/hooks/useProductLookup.js`, `useQueueSync.js` | | |
| Correctif du scan (remise à zéro de la portion) | branche `feat/achraf-…` (PR n°1) | | |

### Bilal Dafir
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Écran Aujourd'hui | `src/screens/TodayScreen.js`, `src/components/today/*` | | |
| Historique (7 / 28 jours, graphiques, poids) | `src/screens/HistoryScreen.js` | | |
| Modifier le repas | `src/screens/EditMealScreen.js` | | |
| Tests automatisés | `__tests__/*` | | |

### Travaux récents fusionnés par pull request
D'après les noms des branches et des commits sur GitHub. **À compléter : l'auteur et la date de chaque PR** (visibles sur la page *Pull requests* du dépôt).

| PR | Contenu | Auteur | Date |
|---|---|---|---|
| n°1 | Correctif du scan : remise à zéro de la portion | | |
| n°2 | Validation uniforme, retours haptiques, clavier | | |
| n°3 | Accessibilité : attributs d'autofill (mots de passe, champs) | | |
| n°4 | Données nutritionnelles hors ligne (CIQUAL / TMCA), correctifs du clavier natif | | |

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