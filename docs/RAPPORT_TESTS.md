# Rapport de tests — Mizane

## 1. Tests automatisés (Jest) — 85 tests, 18 suites

| Suite | Ce qui est vérifié |
|---|---|
| `validation.test.js` | email, mot de passe (8 car.), confirmation, code-barres 8–14 chiffres, grammes, poids, formulaire produit (kcal ≤ 900, macros ≤ 100, sucres ≤ glucides), export CSV protégé contre l'injection de formule |
| `AuthContext.test.js` | refus des mots de passe faibles, hachage salé (jamais en clair), deux sels différents, verrouillage après 5 échecs, suppression du compte avec mot de passe |
| `LoginScreen.test.js` | erreurs de validation en français à l'écran de connexion |
| `nutrition.test.js` | dates françaises, recalcul des portions, statistiques |
| `macroCalculator.test.js` | calcul Mifflin-St Jeor et répartition des macros |
| `openFoodFacts.test.js` | transformation de la réponse API (Nutri-Score, ingrédients, nom par défaut, produit incomplet) |
| `backup.test.js` | sauvegarde relue à l'identique, exclusion de la file d'attente et des rappels, refus des textes invalides ou de mauvaise version, repas invalide qui annule tout, eau bornée, clés dangereuses ignorées |
| `macroChart.test.js` | hauteurs des barres empilées, ligne d'objectif, jour vide, valeurs invalides |
| `about.test.js` | mention ODbL, équipe et encadrante renseignées, liens en https, version de l'application |
| `copyMeals.test.js` | jours sources (avant le jour cible, 14 jours max), libellé « Hier », nouveaux identifiants, heure d'origine conservée, repas d'origine intacts |
| `pdfReport.test.js` | échappement HTML, filtre de période, regroupement par jour, contenu du rapport, nom de produit piégé, rapport vide |
| `offlineCatalog.test.js` | normalisation (accents, ligatures, apostrophes), classement des résultats, reconnaissance des sources, ligne 621 de la base suisse avec fibres et 55 plats marocains, alias en darija, filtre par source, longueur minimale et limite |
| `portions.test.js` | unités ménagères marocaines, unités contextuelles sans doublons, mise à l'échelle des valeurs (fibres comprises), combos |
| `useProductLookup.test.js` | recherche locale (vide, catalogue, identifiant inconnu, cache), recherche distante (file d'attente hors ligne, mise en cache, « introuvable ») |
| `NutritionContext.test.js` | plafond du cache en conservant produits personnels et favoris, vidage du cache, suppression d'un produit, recherches récentes, combos, eau bornée de 0 à 12 |
| `exportCsv.test.js` | neutralisation des formules, guillemets et retours à la ligne, en-tête et colonne des fibres |
| `microsAndStreak.test.js` | cumul sucres / sel / fibres avec filtre de date, série de jours consécutifs |
| `bodyImpact3D.test.js` | couleur des zones de la vue 3D selon le pourcentage de l'objectif ou de la limite |

Commande : `npm test`. Résultat à la livraison : **85/85 réussis** (vérifié sur `main` après la PR n°10, sur deux ordinateurs). Aucun test automatisé ne couvre encore les exercices, le bilan du jour (`dailyBalance`) ni la vue Analytics (`analytics`) : ils sont couverts par les tests manuels 42 à 47. Le bundle Android se génère sans erreur (`npx expo export --platform android`).

## 2. Tests manuels à exécuter sur téléphone (à cocher par le groupe)

| # | Scénario | Résultat attendu | OK ? |
|---|---|---|---|
| 1 | Première ouverture | Introduction affichée une seule fois | ☐ |
| 2 | Inscription avec mots de passe différents | Erreur sous le champ de confirmation | ☐ |
| 3 | 5 mauvais mots de passe | Compte bloqué 5 min, compte à rebours | ☐ |
| 4 | Fermer / rouvrir l'app connecté | Session conservée | ☐ |
| 5 | Scanner un code valide | Fiche produit avec Nutri-Score et valeurs | ☐ |
| 6 | Saisir « 123 » en code manuel | Message « 8 à 14 chiffres » | ☐ |
| 7 | Ajouter un produit au journal | Il apparaît dans la bonne section d'Aujourd'hui | ☐ |
| 8 | Mode avion + scan d'un code inconnu | Message « en attente », récupéré au retour du réseau | ☐ |
| 9 | Mode avion + produit déjà scanné | Fiche affichée depuis le cache | ☐ |
| 10 | Code inconnu → Créer ce produit | Produit enregistré puis fiche ouverte | ☐ |
| 11 | Modifier / supprimer un repas | Totaux mis à jour | ☐ |
| 12 | Historique 7 / 28 jours, tap d'un jour | Ouvre ce jour dans Aujourd'hui | ☐ |
| 13 | Rappels activés (build APK) | Notification à l'heure choisie | ☐ |
| 14 | Export CSV | Fichier avec sucres et sel | ☐ |
| 15 | Supprimer le compte | Retour à la connexion, données effacées | ☐ |
| 16 | Thème sombre | Textes lisibles, pas d'élément illisible | ☐ |
| 17 | Profil → Sauvegarder mes données | Menu de partage avec un texte commençant par `{ "app": "mizane"` | ☐ |
| 18 | Restaurer sans rien coller | Message « Collez d'abord le contenu… », fenêtre ouverte | ☐ |
| 19 | Restaurer le texte « bonjour » puis `{"a":1}` | Messages d'erreur distincts, rien n'est modifié | ☐ |
| 20 | Supprimer des repas, modifier l'objectif, puis restaurer la sauvegarde | Repas et objectif d'origine retrouvés | ☐ |
| 21 | Restaurer dans un autre compte | Données copiées ; le compte d'origine est inchangé | ☐ |
| 22 | Historique 7 jours : graphique Macros par jour | 7 barres empilées, lettres des jours, ligne d'objectif, légende | ☐ |
| 23 | Historique 28 jours | Barres fines, texte « Du … au … » | ☐ |
| 24 | Historique d'un compte sans repas | Pas d'erreur, barres plates | ☐ |
| 25 | Profil → Exporter en PDF, période 7 jours | PDF ouvert via le partage, jours et totaux corrects | ☐ |
| 26 | Export PDF 30 jours et Tout | Les deux périodes fonctionnent | ☐ |
| 27 | Export PDF sans repas | Texte « Aucun repas enregistré sur cette période » | ☐ |
| 28 | Profil, tout en bas : À propos de Mizane | Version 1.1.0, 3 noms, encadrante, mention ODbL | ☐ |
| 29 | Liens de la fenêtre À propos | Open Food Facts et ODbL s'ouvrent dans le navigateur | ☐ |
| 30 | Aujourd'hui avec des repas dans les jours précédents | Bouton de copie visible à côté de Combos | ☐ |
| 31 | Copier un jour depuis la liste | Tous ses repas ajoutés au jour affiché, message de confirmation, totaux mis à jour | ☐ |
| 32 | Copier un jour sur un jour passé (flèche) | Repas ajoutés à ce jour-là, à l'heure d'origine | ☐ |
| 33 | Compte sans repas | Bouton de copie absent, pas d'erreur | ☐ |
| 34 | Version web : ouvrir Aujourd'hui | Plus d'erreur « bouton dans un bouton » dans le terminal | ☐ |
| 35 | Scan → recherche « tajine » en mode avion | Résultats du catalogue local, sans erreur réseau | ☐ |
| 36 | Rechercher « harira » puis « Harira » avec ou sans accent | Mêmes résultats | ☐ |
| 37 | Ajouter un plat marocain avec une portion usuelle | Valeurs recalculées selon la portion, repas ajouté | ☐ |
| 38 | Ajout rapide avec protéines, glucides et lipides | Repas créé, macros comptées dans les totaux | ☐ |
| 39 | Glisser un repas vers la gauche | Confirmation avant suppression ; annuler le conserve | ☐ |
| 40 | Aujourd'hui : corps 3D, changer de couche et simuler des protéines | Couleurs de la zone mises à jour, rien d'enregistré | ☐ |
| 41 | Corps 3D sur un appareil sans WebGL | Repli SVG affiché, pas de plantage | ☐ |
| 42 | Onglet Exercices avec connexion | Liste d'exercices avec images ; recherche « squat » et filtre par muscle fonctionnent | ☐ |
| 43 | Onglet Exercices en mode avion (première ouverture) | Message « Impossible de charger les exercices », pas de plantage | ☐ |
| 44 | Choisir un exercice, durée 30 min, ajouter | Message de confirmation avec la durée et les kcal estimées | ☐ |
| 45 | Retour sur Aujourd'hui | Section EXERCICE avec la séance, carte Bilan du jour : repas − exercices = net, état déficit / objectif atteint / surplus cohérent | ☐ |
| 46 | Supprimer la séance (croix) | Séance retirée, bilan recalculé | ☐ |
| 47 | Historique → Advanced, 7 puis 28 jours | Trois graphiques (calories, macros, poids) ; sélecteur Classique / Advanced sans perte de saisie | ☐ |

## 3. Limites connues
- Les écrans n'ont pas été testés visuellement par automatisation : le tableau du §2 sert à le faire.
- Les rappels sont limités dans Expo Go sur Android.
- Les exercices, le bilan du jour et la vue Analytics n'ont pas encore de tests automatisés (tests manuels 42 à 47).
- Les séances d'exercice sont communes à tous les comptes de l'appareil et absentes des sauvegardes et exports.
- Open Food Facts : la qualité des données dépend des contributeurs ; certains produits n'ont pas de calories (écran « incomplet »).
