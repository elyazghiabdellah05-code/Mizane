// Calculs du graphique « macros par jour » (fonctions pures, testées).
// Chaque jour est une pile de 3 segments en grammes : protéines, glucides, lipides.

const SEGMENTS = ['protein', 'carbs', 'fat'];

const grams = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

export function goalGrams(goal = {}) {
  return SEGMENTS.reduce((sum, key) => sum + grams(goal[key]), 0);
}

// days : tableau issu de weeklyTotals ({ dateKey, label, protein, carbs, fat }).
// area : hauteur en pixels de la zone des barres.
export function buildMacroBars(days = [], goal = {}, area = 100) {
  const target = goalGrams(goal);
  const totals = days.map((d) => SEGMENTS.reduce((sum, key) => sum + grams(d[key]), 0));
  const max = Math.max(target, ...totals, 1);

  const bars = days.map((d, i) => {
    const heights = {};
    SEGMENTS.forEach((key) => {
      heights[key] = Math.round((grams(d[key]) / max) * area);
    });
    return {
      dateKey: d.dateKey,
      label: d.label,
      total: Math.round(totals[i]),
      protein: Math.round(grams(d.protein)),
      carbs: Math.round(grams(d.carbs)),
      fat: Math.round(grams(d.fat)),
      heights,
      empty: totals[i] === 0,
    };
  });

  return {
    bars,
    max,
    goalTotal: Math.round(target),
    goalHeight: target > 0 ? Math.round((target / max) * area) : 0,
  };
}
