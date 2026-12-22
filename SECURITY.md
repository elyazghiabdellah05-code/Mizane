# Politique de sécurité

## Versions prises en charge

Mizane est un projet pédagogique (module de développement mobile, EMSI). Seule la dernière version est maintenue.

| Version | Prise en charge    |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Signaler une vulnérabilité

Si vous découvrez une faille de sécurité, merci de **ne paseas update --branch preview --message "Corrections affichage"** ouvrir une issue publique.

1. Utilisez le signalement privé de GitHub : onglet **Security** du dépôt, puis **Report a vulnerability**.
2. Ou écrivez à : elyazghiabdellah05@gmail.com, avec pour objet « Sécurité Mizane ».

Indiquez si possible : la version, les étapes pour reproduire le problème, l'impact que vous constatez, et si vous le pouvez, une capture d'écran.

## Délais de réponse

Le projet est maintenu par des étudiants, sans astreinte :

- accusé de réception sous **7 jours** ;
- première analyse et réponse sous **14 jours** ;
- si la faille est confirmée, correction dès que possible et information de la personne qui l'a signalée ; si elle n'est pas retenue, une explication vous est donnée.

Merci de ne pas divulguer publiquement la faille avant sa correction.

## Ce que l'application protège

- Les mots de passe ne sont jamais stockés en clair (sel aléatoire + SHA-256).
- La session est conservée dans le stockage sécurisé du téléphone.
- Les données restent sur l'appareil : il n'y a pas de serveur Mizane.
- L'application n'envoie à Open Food Facts que le code-barres ou le texte recherché.

## Limites connues (hors périmètre)

- Les comptes sont **locaux** : pas de récupération de mot de passe, pas de synchronisation entre appareils.
- Une personne qui a un accès complet au téléphone déverrouillé a accès aux données de l'application.
- Le hachage SHA-256 salé est adapté à un projet pédagogique ; une application commerciale utiliserait un algorithme lent (bcrypt, argon2) côté serveur.
- Les données produits viennent d'Open Food Facts (contributions de volontaires) et ne sont pas garanties exactes.# Politique de sécurité

## Versions prises en charge

Mizane est un projet pédagogique (module de développement mobile, EMSI). Seule la dernière version est maintenue.

| Version | Prise en charge    |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Signaler une vulnérabilité

Si vous découvrez une faille de sécurité, merci de **ne pas** ouvrir une issue publique.

1. Utilisez le signalement privé de GitHub : onglet **Security** du dépôt, puis **Report a vulnerability**.
2. Ou écrivez à : elyazghiabdellah05@gmail.com, avec pour objet « Sécurité Mizane ».

Indiquez si possible : la version, les étapes pour reproduire le problème, l'impact que vous constatez, et si vous le pouvez, une capture d'écran.

## Délais de réponse

Le projet est maintenu par des étudiants, sans astreinte :

- accusé de réception sous **7 jours** ;
- première analyse et réponse sous **14 jours** ;
- si la faille est confirmée, correction dès que possible et information de la personne qui l'a signalée ; si elle n'est pas retenue, une explication vous est donnée.

Merci de ne pas divulguer publiquement la faille avant sa correction.

## Ce que l'application protège

- Les mots de passe ne sont jamais stockés en clair (sel aléatoire + SHA-256).
- La session est conservée dans le stockage sécurisé du téléphone.
- Les données restent sur l'appareil : il n'y a pas de serveur Mizane.
- L'application n'envoie à Open Food Facts que le code-barres ou le texte recherché.

## Limites connues (hors périmètre)

- Les comptes sont **locaux** : pas de récupération de mot de passe, pas de synchronisation entre appareils.
- Une personne qui a un accès complet au téléphone déverrouillé a accès aux données de l'application.
- Le hachage SHA-256 salé est adapté à un projet pédagogique ; une application commerciale utiliserait un algorithme lent (bcrypt, argon2) côté serveur.
- Les données produits viennent d'Open Food Facts (contributions de volontaires) et ne sont pas garanties exactes.k