// Copie de repas d'un jour vers un autre (fonctions pures, testées).

import { toDateKey, addDaysToKey, dateFromKey, formatDateFr } from './nutrition';

export const COPY_LOOKBACK_DAYS = 14;

// Jours (avant le jour affiché) qui contiennent des repas : du plus récent au plus ancien.
export function copySourceDays(meals = [], targetKey, lookback = COPY_LOOKBACK_DAYS) {
  const oldest = addDaysToKey(targetKey, -lookback);
  const map = {};
  meals.forEach((m) => {
    const key = toDateKey(m.loggedAt);
    if (key >= targetKey || key < oldest) return;
    if (!map[key]) map[key] = { dateKey: key, count: 0, kcal: 0 };
    map[key].count += 1;
    map[key].kcal += Number(m.nutrients?.kcal) || 0;
  });
  return Object.values(map)
    .map((d) => ({ ...d, kcal: Math.round(d.kcal) }))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

// « Hier · Lun. 21 déc. » ou « Dim. 20 déc. »
export function sourceDayLabel(dateKey, targetKey) {
  const base = formatDateFr(dateKey);
  return dateKey === addDaysToKey(targetKey, -1) ? `Hier · ${base}` : base;
}

// Nouveaux repas (nouveaux identifiants) placés sur le jour cible, à l'heure d'origine.
export function copyMealsToDay(sourceMeals = [], targetKey, stamp = Date.now()) {
  return sourceMeals.map((m, idx) => {
    const when = dateFromKey(targetKey);
    const original = new Date(m.loggedAt);
    if (!Number.isNaN(original.getTime())) when.setHours(original.getHours(), original.getMinutes(), 0, 0);
    return { ...m, id: `copyday_${stamp}_${idx}`, loggedAt: when.toISOString() };
  });
}
