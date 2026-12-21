import { scaleNutriments, dailyTotals, kcalFromMacros } from '../src/utils/nutrition';

describe('nutrition utils', () => {
  test('kcalFromMacros uses 4/4/9 formula', () => {
    expect(kcalFromMacros(10, 20, 5)).toBe(165);
    expect(kcalFromMacros(0, 0, 0)).toBe(0);
  });

  test('scaleNutriments scales per-100g values accurately', () => {
    const per100 = { kcal: 250, protein: 12, carbs: 30, fat: 8, sugar: 4, salt: 0.5 };
    expect(scaleNutriments(per100, 50)).toEqual({
      kcal: 125,
      protein: 6,
      carbs: 15,
      fat: 4,
      sugar: 2,
      salt: 0.3,
    });
  });

  test('dailyTotals sums meals and filters by dateKey when provided', () => {
    const meals = [
      { loggedAt: '2026-05-01T08:00:00', nutrients: { kcal: 300, protein: 15, carbs: 40, fat: 8 } },
      { loggedAt: '2026-05-01T13:00:00', nutrients: { kcal: 500, protein: 35, carbs: 50, fat: 14 } },
      { loggedAt: '2026-05-02T09:00:00', nutrients: { kcal: 400, protein: 20, carbs: 45, fat: 12 } },
    ];
    expect(dailyTotals(meals, '2026-05-01')).toEqual({
      kcal: 800,
      protein: 50,
      carbs: 90,
      fat: 22,
    });
  });
});
import { addDaysToKey, formatDateFr, dateFromKey, weeklyTotals } from '../src/utils/nutrition';
import { rescaleMeal, computeStats } from '../src/utils/mealMath';

describe('dates en français', () => {
  test('formatDateFr', () => {
    expect(formatDateFr('2026-12-21')).toBe('Lun. 21 déc.');
  });
  test('addDaysToKey passe le changement de mois', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('dateFromKey', () => {
    expect(dateFromKey('2026-05-02').getDate()).toBe(2);
  });
  test('weeklyTotals renvoie 7 jours consécutifs finissant à la date donnée', () => {
    const w = weeklyTotals([], 7, new Date(2026, 11, 21));
    expect(w).toHaveLength(7);
    expect(w[6].dateKey).toBe('2026-12-21');
    expect(w[0].dateKey).toBe('2026-12-15');
  });
});

describe('EditMeal : règle de trois', () => {
  const meal = { grams: 100, nutrients: { kcal: 200, protein: 10, carbs: 20, fat: 5, sugar: 4, salt: 0.5 } };
  test('double la quantité', () => {
    expect(rescaleMeal(meal, 200)).toEqual({ kcal: 400, protein: 20, carbs: 40, fat: 10, sugar: 8, salt: 1 });
  });
  test('moitié', () => {
    expect(rescaleMeal(meal, 50).kcal).toBe(100);
  });
});

describe('Historique : statistiques', () => {
  test('moyenne sur les jours renseignés et répartition à 100 %', () => {
    const days = [
      { kcal: 2000, protein: 100, carbs: 250, fat: 70 },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      { kcal: 2400, protein: 120, carbs: 300, fat: 80 },
    ];
    const s = computeStats(days, 2200);
    expect(s.loggedDays).toBe(2);
    expect(s.onTrackDays).toBe(1);
    expect(s.kcal).toBe(2200);
    expect(s.pPct + s.cPct + s.fPct).toBe(100);
  });
  test('aucune donnée : pas de NaN', () => {
    const s = computeStats([{ kcal: 0, protein: 0, carbs: 0, fat: 0 }], 2000);
    expect(s.kcal).toBe(0);
    expect(s.pPct).toBe(0);
  });
});
