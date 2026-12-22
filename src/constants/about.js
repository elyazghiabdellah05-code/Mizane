// Informations affichées dans l'écran « À propos » : modifiez-les ici, pas dans l'écran.

export const SCHOOL = {
  name: 'EMSI — Campus Casa Anfa',
  classe: '4IIRA G1',
  year: '2026-2027',
  module: 'Développement mobile (React Native)',
};

export const SUPERVISOR = 'Mme Fatima Zahra Fagroud';

export const TEAM = [
  { name: 'Abdellah El Yazghi', role: 'Chef de groupe' },
  { name: 'Achraf Nasser-eddine', role: 'Développeur' },
  { name: 'Bilal Dafir', role: 'Développeur' },
];

export const LINKS = {
  openFoodFacts: 'https://world.openfoodfacts.org',
  odbl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  securityPolicy: 'https://github.com/elyazghiabdellah05-code/Mizane/security/policy',
};

export const OPEN_FOOD_FACTS_CREDIT =
  'Les données produits viennent d’Open Food Facts, base collaborative libre. © Open Food Facts contributors, licence ODbL (Open Database License). Les valeurs nutritionnelles sont données à titre indicatif.';

export const PRIVACY_POINTS = [
  'Vos données restent sur votre téléphone : il n’y a pas de serveur Mizane.',
  'Les mots de passe ne sont jamais stockés en clair : ils sont salés puis hachés (SHA-256).',
  'La session est gardée dans le stockage sécurisé du téléphone.',
  'Après 5 mots de passe erronés, la connexion est bloquée 5 minutes.',
  'Seul le code-barres d’un produit est envoyé à Open Food Facts pour le retrouver.',
  'Supprimer le compte efface aussi toutes ses données.',
];
