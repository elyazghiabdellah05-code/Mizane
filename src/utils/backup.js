// Sauvegarde et restauration des données d'un utilisateur (format JSON).
// Les mots de passe et la session ne sont JAMAIS inclus : seulement le journal et les réglages.

export const BACKUP_VERSION = 1;
export const BACKUP_MAX_CHARS = 5 * 1024 * 1024;

const DATA_KEYS = ['goal', 'meals', 'products', 'waterByDate', 'favorites', 'weightLog', 'combos', 'weightGoal'];
const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isValidDate = (v) => typeof v === 'string' && !Number.isNaN(new Date(v).getTime());

export function buildBackup(state, now = new Date()) {
  const data = {};
  DATA_KEYS.forEach((key) => {
    data[key] = state[key] === undefined ? null : state[key];
  });
  return JSON.stringify({ app: 'mizane', version: BACKUP_VERSION, exportedAt: now.toISOString(), data }, null, 2);
}

function fail(error) {
  return { ok: false, error };
}

// Vérifie le texte collé et renvoie des données propres, ou une erreur lisible en français.
export function parseBackup(text) {
  const raw = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!raw) return fail('Collez d’abord le contenu de votre sauvegarde.');
  if (raw.length > BACKUP_MAX_CHARS) return fail('La sauvegarde est trop volumineuse.');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail('Ce texte n’est pas une sauvegarde valide. Copiez-la en entier, de « { » à « } ».');
  }
  if (!isObject(parsed) || parsed.app !== 'mizane' || !isObject(parsed.data)) {
    return fail('Ce texte ne vient pas d’une sauvegarde Mizane.');
  }
  if (parsed.version !== BACKUP_VERSION) {
    return fail('La version de cette sauvegarde n’est pas prise en charge.');
  }

  const d = parsed.data;

  const goal = d.goal;
  if (!isObject(goal) || !['kcal', 'protein', 'carbs', 'fat'].every((k) => isNum(goal[k]) && goal[k] >= 0)) {
    return fail('Les objectifs de la sauvegarde sont invalides.');
  }

  if (!Array.isArray(d.meals)) return fail('Le journal de la sauvegarde est invalide.');
  const meals = [];
  for (const m of d.meals) {
    if (!isObject(m) || typeof m.id !== 'string' || typeof m.name !== 'string' || !isValidDate(m.loggedAt) || !isObject(m.nutrients)) {
      return fail('Un repas de la sauvegarde est invalide : restauration annulée.');
    }
    meals.push(m);
  }

  const products = {};
  if (d.products !== null && d.products !== undefined) {
    if (!isObject(d.products)) return fail('Les produits de la sauvegarde sont invalides.');
    for (const [barcode, p] of Object.entries(d.products)) {
      if (FORBIDDEN_KEYS.includes(barcode)) continue;
      if (!isObject(p) || typeof p.name !== 'string') return fail('Un produit de la sauvegarde est invalide.');
      products[barcode] = p;
    }
  }

  const waterByDate = {};
  if (isObject(d.waterByDate)) {
    for (const [day, cups] of Object.entries(d.waterByDate)) {
      if (FORBIDDEN_KEYS.includes(day)) continue;
      if (isNum(cups)) waterByDate[day] = Math.max(0, Math.min(12, Math.round(cups)));
    }
  }

  const favorites = Array.isArray(d.favorites) ? d.favorites.filter((b) => typeof b === 'string') : [];
  const weightLog = Array.isArray(d.weightLog)
    ? d.weightLog.filter((w) => isObject(w) && typeof w.dateKey === 'string' && isNum(w.kg) && w.kg > 0)
    : [];
  const combos = Array.isArray(d.combos)
    ? d.combos.filter((c) => isObject(c) && typeof c.id === 'string' && typeof c.name === 'string')
    : [];
  const weightGoal = isNum(d.weightGoal) && d.weightGoal > 0 ? d.weightGoal : null;

  return {
    ok: true,
    data: {
      goal: { kcal: goal.kcal, protein: goal.protein, carbs: goal.carbs, fat: goal.fat },
      meals,
      products,
      waterByDate,
      favorites,
      weightLog,
      combos,
      weightGoal,
    },
    summary: { meals: meals.length, products: Object.keys(products).length, weights: weightLog.length },
  };
}
