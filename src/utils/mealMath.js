// Calculs purs (sans React) utilisés par les écrans Historique et Modifier le repas.

const round1 = (n) => Math.round(n * 10) / 10;

// Recalcule les valeurs nutritionnelles d'un repas pour une nouvelle quantité (règle de trois).
export function rescaleMeal(meal, grams) {
  const base = Math.max(1, Number(meal.grams) || 100);
  const f = grams / base;
  const n = meal.nutrients || {};
  return {
    kcal: Math.round((Number(n.kcal) || 0) * f),
    protein: round1((Number(n.protein) || 0) * f),
    carbs: round1((Number(n.carbs) || 0) * f),
    fat: round1((Number(n.fat) || 0) * f),
    sugar: round1((Number(n.sugar) || 0) * f),
    salt: round1((Number(n.salt) || 0) * f),
  };
}

export function computeStats(days, goalKcal) {
  let loggedDays = 0;
  let onTrackDays = 0;
  const sum = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  days.forEach((d) => {
    if (d.kcal > 0) {
      loggedDays += 1;
      if (d.kcal <= goalKcal) onTrackDays += 1;
      sum.kcal += d.kcal;
      sum.protein += d.protein;
      sum.carbs += d.carbs;
      sum.fat += d.fat;
    }
  });
  // Moyenne calculée sur les jours renseignés uniquement.
  const n = Math.max(1, loggedDays);
  const pCal = sum.protein * 4;
  const cCal = sum.carbs * 4;
  const fCal = sum.fat * 9;
  const total = pCal + cCal + fCal;
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return {
    loggedDays,
    onTrackDays,
    kcal: Math.round(sum.kcal / n),
    protein: Math.round(sum.protein / n),
    carbs: Math.round(sum.carbs / n),
    fat: Math.round(sum.fat / n),
    pPct: pct(pCal),
    cPct: pct(cCal),
    fPct: total > 0 ? Math.max(0, 100 - pct(pCal) - pct(cCal)) : 0,
  };
}

