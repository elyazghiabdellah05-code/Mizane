export const MEAL_TYPES = [
  { key: 'breakfast', label: 'Petit-déjeuner' },
  { key: 'lunch', label: 'Déjeuner' },
  { key: 'dinner', label: 'Dîner' },
  { key: 'snack', label: 'Collation' },
];

export const MEAL_LABELS = Object.fromEntries(MEAL_TYPES.map((m) => [m.key, m.label]));

// Repas proposé par défaut selon l'heure de la journée.
export function mealTypeForNow(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 18) return 'snack';
  return 'dinner';
}
