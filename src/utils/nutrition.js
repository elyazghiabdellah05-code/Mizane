const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

export function toDateKey(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function kcalFromMacros(protein = 0, carbs = 0, fat = 0) {
  return Math.round(
    (Number(protein) || 0) * 4 +
      (Number(carbs) || 0) * 4 +
      (Number(fat) || 0) * 9
  );
}

export function scaleNutriments(per100g = {}, grams = 100) {
  const factor = Math.max(0, Number(grams) || 0) / 100;
  const scaled = {
    kcal: Math.round((Number(per100g.kcal) || 0) * factor),
    protein: round1((Number(per100g.protein) || 0) * factor),
    carbs: round1((Number(per100g.carbs) || 0) * factor),
    fat: round1((Number(per100g.fat) || 0) * factor),
    sugar: round1((Number(per100g.sugar) || 0) * factor),
    salt: round1((Number(per100g.salt) || 0) * factor),
  };
  if (per100g.fiber !== undefined && per100g.fiber !== null) {
    scaled.fiber = round1((Number(per100g.fiber) || 0) * factor);
  }
  return scaled;
}

export function scaleComboItems(items = [], multiplier = 1) {
  const factor = Math.max(0.1, Number(multiplier) || 1);
  return items.map((item) => {
    const n = item?.nutrients || {};
    const nextNutrients = {
      kcal: Math.round((Number(n.kcal) || 0) * factor),
      protein: round1((Number(n.protein) || 0) * factor),
      carbs: round1((Number(n.carbs) || 0) * factor),
      fat: round1((Number(n.fat) || 0) * factor),
      sugar: round1((Number(n.sugar) || 0) * factor),
      salt: round1((Number(n.salt) || 0) * factor),
    };
    if (n.fiber !== undefined && n.fiber !== null) {
      nextNutrients.fiber = round1((Number(n.fiber) || 0) * factor);
    }
    return {
      ...item,
      grams: Math.max(1, Math.round((Number(item?.grams) || 100) * factor)),
      nutrients: nextNutrients,
    };
  });
}

export function comboTotals(items = [], multiplier = 1) {
  const scaled = scaleComboItems(items, multiplier);
  const sum = scaled.reduce(
    (acc, item) => {
      const n = item.nutrients || {};
      acc.kcal += Number(n.kcal) || 0;
      acc.protein += Number(n.protein) || 0;
      acc.carbs += Number(n.carbs) || 0;
      acc.fat += Number(n.fat) || 0;
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
  return {
    kcal: Math.round(sum.kcal),
    protein: round1(sum.protein),
    carbs: round1(sum.carbs),
    fat: round1(sum.fat),
  };
}

export function dailyTotals(meals = [], dateKey = null) {
  const filtered = dateKey
    ? meals.filter((m) => toDateKey(m.loggedAt) === dateKey)
    : meals;

  const sum = filtered.reduce(
    (acc, meal) => {
      const n = meal.nutrients || {};
      acc.kcal += Number(n.kcal) || 0;
      acc.protein += Number(n.protein) || 0;
      acc.carbs += Number(n.carbs) || 0;
      acc.fat += Number(n.fat) || 0;
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    kcal: Math.round(sum.kcal),
    protein: round1(sum.protein),
    carbs: round1(sum.carbs),
    fat: round1(sum.fat),
  };
}

export function dailyMicros(meals = [], dateKey = null) {
  const filtered = dateKey
    ? meals.filter((m) => toDateKey(m.loggedAt) === dateKey)
    : meals;

  const sum = filtered.reduce(
    (acc, meal) => {
      const n = meal.nutrients || {};
      acc.sugar += Number(n.sugar) || 0;
      acc.salt += Number(n.salt) || 0;
      acc.fiber += Number(n.fiber) || 0;
      return acc;
    },
    { sugar: 0, salt: 0, fiber: 0 }
  );

  return {
    sugar: round1(sum.sugar),
    salt: round1(sum.salt),
    fiber: round1(sum.fiber),
  };
}

const SHORT_DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export function weeklyTotals(meals = [], days = 7, endDate = new Date()) {
  const result = [];
  const end = new Date(endDate);
  end.setHours(12, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = toDateKey(d);
    const totals = dailyTotals(meals, key);
    result.push({
      dateKey: key,
      label: SHORT_DAYS[d.getDay()],
      ...totals,
    });
  }
  return result;
}

const DAYS_FR = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// « 2026-12-21 » -> Date locale (midi, pour éviter les décalages d'heure d'été).
export function dateFromKey(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToKey(dateKey, days) {
  const d = dateFromKey(dateKey);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

// Série de jours consécutifs renseignés (tolère aujourd'hui vide si hier est renseigné).
export function computeStreak(meals = [], todayKey = toDateKey(new Date())) {
  if (!Array.isArray(meals) || meals.length === 0) return 0;
  const loggedDates = new Set();
  for (let i = 0; i < meals.length; i += 1) {
    const m = meals[i];
    if (m && m.loggedAt) {
      loggedDates.add(toDateKey(m.loggedAt));
    }
  }
  if (loggedDates.size === 0) return 0;

  let cursor = loggedDates.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  if (!loggedDates.has(cursor)) return 0;

  let streak = 0;
  while (loggedDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

// « Lun. 21 déc. »
export function formatDateFr(dateKey) {
  const d = dateFromKey(dateKey);
  const day = DAYS_FR[d.getDay()];
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${d.getDate()} ${MONTHS_FR[d.getMonth()]}`;
}

export function formatMonthDayFr(dateKey) {
  const d = dateFromKey(dateKey);
  return `${d.getDate()} ${MONTHS_FR[d.getMonth()]}`;
}
