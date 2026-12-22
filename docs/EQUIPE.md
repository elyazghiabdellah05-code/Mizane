# Équipe et suivi du projet — Mizane

Dépôt GitHub (privé) : https://github.com/elyazghiabdellah05-code/Mizane
Filière : EMSI — S7 — Développement mobile (React Native)

## Membres

| Membre | GitHub | Rôle | Responsabilités principales |
|---|---|---|---|
| Abdellah El Yazghi | elyazghiabdellah05-code | Chef de groupe | Coordination, navigation (React Navigation), authentification, écran Profil, documentation |
| Achraf Nasser-eddine | achrafnassereddine | Développeur | Scan, Fiche produit, Création de produit, API Open Food Facts |
| Bilal (nom complet à compléter) | bilaldafir | Développeur | Aujourd'hui, Historique, Modifier le repas, tests |

## Fiche de tâches par étudiant

Consigne du cours : chaque membre doit pouvoir expliquer tout le code qu'il présente.

### Abdellah El Yazghi
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Navigation (stack + onglets) | `src/navigation/RootNavigator.js` | | |
| Authentification (inscription, connexion, session, verrouillage) | `src/context/AuthContext.js`, `src/screens/LoginScreen.js`, `RegisterScreen.js` | | |
| Introduction | `src/screens/IntroScreen.js` | | |
| Profil (objectifs, rappels, export CSV, suppression du compte) | `src/screens/ProfileScreen.js`, `src/components/profile/*` | | |
| Documentation | `README.md`, `docs/*` | | |

### Achraf Nasser-eddine
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Scan (caméra, saisie manuelle, recherche, favoris et récents) | `src/screens/ScanScreen.js`, `src/components/scan/*` | 21/12/2026 | `feat/achraf-scan-api` |
| Fiche produit | `src/screens/ProductDetailScreen.js` | 21/12/2026 | `feat/achraf-scan-api` |
| Création / modification de produit | `src/screens/CreateProductScreen.js` | | |
| Service API et file d'attente hors-ligne | `src/services/openFoodFacts.js`, `src/hooks/useProductLookup.js`, `useQueueSync.js` | 21/12/2026 | `feat/achraf-scan-api` |

### Bilal
| Tâche | Fichiers | Dates | Commits |
|---|---|---|---|
| Écran Aujourd'hui | `src/screens/TodayScreen.js`, `src/components/today/*` | | |
| Historique (7 / 28 jours, graphiques, poids) | `src/screens/HistoryScreen.js` | | |
| Modifier le repas | `src/screens/EditMealScreen.js` | | |
| Tests automatisés | `__tests__/*` | | |

## Journal des réunions

| N° | Date | Présents | Décisions | Actions (qui / quoi / pour quand) |
|---|---|---|---|---|
| 1 | 21/12/2026 | Abdellah, Achraf, Bilal | Choix du nom Mizane, du thème Papier vert et des écrans ; création du dépôt GitHub | Chacun accepte l'invitation GitHub et clone le dépôt |
| 2 | | | | |
| 3 | | | | |

## Règles de travail Git

- une branche par fonctionnalité (`feature/scan`, `feature/profil`, `feature/historique`…) ;
- on ne pousse pas directement sur `main` : pull request, relue par un autre membre ;
- messages de commit clairs (« Ajout de la validation du code-barres ») ;
- l'email `git config` doit être celui du compte GitHub, pour que les commits apparaissent sous le bon profil.