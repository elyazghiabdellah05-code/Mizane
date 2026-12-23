# Guide utilisateur — Mizane

## Premiers pas
1. **Introduction** : 3 écrans à la première ouverture (« Passer » possible). Pour la revoir : Profil → *Revoir l'introduction*.
2. **Créer un compte** : nom, email, mot de passe (8 caractères minimum), confirmation. Le mot de passe ne peut pas être récupéré : notez-le.
3. **Connexion** : après 5 mots de passe erronés, la connexion est bloquée 5 minutes.

## Aujourd'hui
- Anneau/chiffre des calories restantes, macros, limites sucre et sel.
- Quatre sections de repas : bouton **Ajouter** pour scanner directement dans la bonne section ; touchez un repas pour le modifier.
- Eau : boutons +/−. Ajout rapide (nom, calories, et protéines / glucides / lipides si vous les connaissez) et combos pour les repas fréquents.
- Glissez un repas pour le supprimer : une confirmation est demandée.
- **Corps 3D** : la silhouette change de couleur selon vos objectifs du jour (vert : atteint, orange : en progression, neutre : apport faible, rouge : limite dépassée). Choisissez les couches à afficher (peau, nerfs, muscles, organes, os) et simulez un apport de protéines ou d'eau pour voir l'effet, sans rien enregistrer.
- Flèches pour changer de jour (pas de jours futurs).

### Bilan du jour et exercices
La carte **Bilan du jour** résume la journée : calories des repas, moins les calories brûlées par vos exercices, égale le net. Le mot en haut à droite indique l'état : *déficit* (il vous reste plus de 150 kcal), *objectif atteint* (à ±150 kcal) ou *surplus* (plus de 150 kcal au-dessus). Plus bas, la section **EXERCICE** liste les séances du jour avec leur durée et leurs calories ; touchez la croix d'une séance pour la supprimer.

### Copier un jour
Si des repas existent dans les 14 jours précédents, un bouton à icône de copie apparaît en haut à droite, à côté de *Combos*. Touchez-le, choisissez un jour dans la liste (« Hier », puis les dates) : **tous** ses repas sont ajoutés à la journée affichée, à leur heure d'origine. Vous pouvez aussi afficher un jour passé avec la flèche et y copier un autre jour. Le bouton **Copier hier** de chaque section copie uniquement ce type de repas.

## Scanner un produit
1. Onglet **Scan** : visez le code-barres (lampe disponible).
2. Pas de caméra ? Saisissez le code (8 à 14 chiffres) ou cherchez par nom. La recherche fonctionne aussi **sans réseau** grâce au catalogue intégré (base suisse : 1 216 entrées, et 55 plats marocains ; Ciqual et TMCA prévus en import ultérieur) : tapez par exemple « tajine » ou « harira », les accents sont facultatifs. Pour ces aliments, choisissez une portion usuelle (verre, cuillère, part…) ou des grammes.
3. Sous le champ : vos **favoris et récents** en un tap.
4. Sur la **fiche produit** : choisissez la portion et le repas, puis **Ajouter à mon journal**.
5. Produit introuvable ou incomplet : **Créer ce produit** (il restera sur votre téléphone).
6. Sans réseau : le code est mémorisé et récupéré automatiquement au retour de la connexion.

## Exercices
L'onglet **Exercices** charge un catalogue d'exercices (connexion internet nécessaire) avec images.
1. Cherchez par nom ou matériel, ou filtrez par muscle (jambes, pecs, dos, épaules, biceps, triceps, abdos).
2. Touchez un exercice, saisissez la **durée** en minutes, puis ajoutez-le.
3. Les calories brûlées sont **estimées** : effort moyen du type d'exercice × votre poids × durée. C'est une estimation, pas une mesure.
4. La séance apparaît dans la section EXERCICE d'Aujourd'hui et dans le bilan du jour.

Les séances restent sur le téléphone. Elles ne sont pas encore incluses dans la sauvegarde JSON, l'export CSV ni le PDF.

## Historique
Un sélecteur en haut propose deux vues : **Classique** et **Advanced**.

### Vue Classique
Basculez entre **7 jours** et **28 jours**, touchez un jour de la carte de chaleur pour l'ouvrir dans Aujourd'hui, saisissez votre poids et suivez votre objectif.

Le graphique **Macros par jour** montre, pour chaque jour, les grammes de protéines (vert), glucides (gris) et lipides (foncé) en barres empilées. La ligne indique votre objectif total en grammes.

### Vue Advanced (graphiques Chart.js)
Choisissez 7 ou 28 jours. Trois graphiques : calories consommées par rapport à l'objectif, macros empilées par jour et évolution du poids. Une ligne de résumé donne le nombre de jours renseignés et la moyenne en kcal. Si un graphique ne peut pas s'afficher, ses valeurs sont données sous forme de tableau.

## Profil
Objectifs (calculateur), objectif de poids, rappels (eau, repas), thème, changement de nom / mot de passe, **Se déconnecter**, **Supprimer mon compte et mes données** (confirmation par mot de passe). La section *Démonstration* charge 7 jours d'exemples (remplace vos repas).

### Mes données : exporter et sauvegarder
- **Exporter mon journal (CSV)** : tableau lisible dans un tableur.
- **Exporter en PDF** : choisissez 7 jours, 30 jours ou Tout, puis *Créer le PDF*. Le rapport contient votre profil, vos objectifs, votre poids et vos repas jour par jour. Un menu de partage s'ouvre pour l'enregistrer ou l'envoyer.
- **Sauvegarder mes données (JSON)** : le téléphone vous propose de partager un texte. Envoyez-le-vous (mail, note, messagerie) et conservez-le.
- **Restaurer une sauvegarde** : collez ce texte dans la fenêtre puis *Restaurer*. Vos repas, produits, objectifs, poids et favoris actuels sont **remplacés** par ceux de la sauvegarde. Le mot de passe n'est jamais inclus.

## À propos
Tout en bas du Profil, *À propos de Mizane* affiche la version, l'équipe, l'encadrante, la mention de la licence **Open Food Facts (ODbL)** et un résumé de ce qui est fait pour protéger vos données.

## Problèmes fréquents
| Problème | Solution |
|---|---|
| Caméra noire | Autoriser la caméra dans les réglages du téléphone |
| « Produit introuvable » | Vérifier le code, ou créer le produit |
| Pas de rappels | Autoriser les notifications ; non fiable dans Expo Go sur Android |
| Mot de passe oublié | Non récupérable : créer un nouveau compte |
| « Ce texte n'est pas une sauvegarde valide » | Copier la sauvegarde en entier, de `{` jusqu'au dernier `}` |
| Le PDF ne se crée pas | Réessayer ; vérifier que le téléphone propose le partage de fichiers |
| « Impossible de charger les exercices » | Vérifier la connexion internet, puis rouvrir l'onglet Exercices |
