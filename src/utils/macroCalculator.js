export const ACTIVITY_LEVELS = [
  { key: 'sedentary', label: "Sédentaire (peu ou pas d'exercice)", factor: 1.2 },
  { key: 'light', label: 'Léger (1 à 3 jours par semaine)', factor: 1.375 },
  { key: 'moderate', label: 'Modéré (4 à 5 jours par semaine)', factor: 1.55 },
  { key: 'active', label: 'Actif (exercice quotidien)', factor: 1.725 },
  { key: 'veryActive', label: 'Très actif (entraînement intense)', factor: 1.9 },
];

export const GOAL_MODES = [
  { key: 'loss', label: 'Perte de poids', delta: -500 },
  { key: 'mildLoss', label: 'Perte légère', delta: -250 },
  { key: 'maintain', label: 'Maintien', delta: 0 },
  { key: 'mildGain', label: 'Prise légère', delta: 250 },
  { key: 'gain', label: 'Prise de poids', delta: 500 },
];

export const MACRO_PLANS = [
  { key: 'balanced', label: 'Équilibré', p: 0.25, c: 0.5, f: 0.25 },
  { key: 'highProtein', label: 'Riche en protéines', p: 0.35, c: 0.4, f: 0.25 },
  { key: 'lowCarb', label: 'Pauvre en glucides', p: 0.35, c: 0.25, f: 0.4 },
  { key: 'lowFat', label: 'Pauvre en lipides', p: 0.25, c: 0.55, f: 0.2 },
];

export function calculateMacros({
  age = 25,
  sex = 'male',
  heightCm = 175,
  weightKg = 70,
  activityKey = 'moderate',
  goalKey = 'maintain',
  planKey = 'balanced',
}) {
  const safeAge = Math.max(15, Math.min(100, Number(age) || 25));
  const safeHeight = Math.max(120, Math.min(240, Number(heightCm) || 175));
  const safeWeight = Math.max(35, Math.min(250, Number(weightKg) || 70));

  const bmr =
    10 * safeWeight +
    6.25 * safeHeight -
    5 * safeAge +
    (sex === 'female' ? -161 : 5);

  const activity = ACTIVITY_LEVELS.find((a) => a.key === activityKey) || ACTIVITY_LEVELS[2];
  const goal = GOAL_MODES.find((g) => g.key === goalKey) || GOAL_MODES[2];
  const plan = MACRO_PLANS.find((p) => p.key === planKey) || MACRO_PLANS[0];

  const tdee = bmr * activity.factor;
  const kcal = Math.max(1200, Math.round(tdee + goal.delta));

  const protein = Math.round((kcal * plan.p) / 4);
  const carbs = Math.round((kcal * plan.c) / 4);
  const fat = Math.round((kcal * plan.f) / 9);

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal,
    protein,
    carbs,
    fat,
  };
}