# Rapport de tests — Mizane

## 1. Tests automatisés (Jest) — 31 tests, 6 suites

| Suite | Ce qui est vérifié |
|---|---|
| `validation.test.js` | email, mot de passe (8 car.), confirmation, code-barres 8–14 chiffres, grammes, poids, formulaire produit (kcal ≤ 900, macros ≤ 100, sucres ≤ glucides), export CSV protégé contre l'injection de formule |
| `AuthContext.test.js` | refus des mots de passe faibles, hachage salé (jamais en clair), deux sels différents, verrouillage après 5 échecs, suppression du compte avec mot de passe |
| `LoginScreen.test.js` | erreurs de validation en français à l'écran de connexion |
| `nutrition.test.js` | dates françaises, recalcul des portions, statistiques |
| `macroCalculator.test.js` | calcul Mifflin-St Jeor et répartition des macros |
| `openFoodFacts.test.js` | transformation de la réponse API (Nutri-Score, ingrédients, nom par défaut, produit incomplet) |

Commande : `npm test`. Résultat à la livraison : **31/31 réussis**. Le bundle Android se génère sans erreur (`npx expo export --platform android`).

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

## 3. Limites connues
- Les écrans n'ont pas été testés visuellement par automatisation : le tableau du §2 sert à le faire.
- Les rappels sont limités dans Expo Go sur Android.
- Open Food Facts : la qualité des données dépend des contributeurs ; certains produits n'ont pas de calories (écran « incomplet »).
