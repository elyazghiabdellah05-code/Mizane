import { MEAL_LABELS } from '../../constants/meals';

const HEADER = 'date,repas,nom,grammes,kcal,proteines_g,glucides_g,lipides_g,sucres_g,sel_g,fibres_g';

// Un tableur interprète une cellule qui commence par = + - @ comme une formule :
// on la préfixe d'une apostrophe pour qu'elle reste du texte.
export function safeText(value) {
  let text = String(value ?? '').replace(/[\r\n]+/g, ' ');
  if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function buildCsv(meals) {
  const rows = meals.map((m) => {
    const n = m.nutrients || {};
    return [
      safeText(m.loggedAt),
      safeText(MEAL_LABELS[m.mealType] || m.mealType),
      safeText(m.name),
      num(m.grams),
      num(n.kcal),
      num(n.protein),
      num(n.carbs),
      num(n.fat),
      num(n.sugar),
      num(n.salt),
      num(n.fiber),
    ].join(',');
  });
  return [HEADER, ...rows].join('\n');
}
