import { buildMacroBars, goalGrams } from '../src/utils/macroChart';

const goal = { kcal: 2000, protein: 100, carbs: 200, fat: 50 };

describe('graphique des macros', () => {
  test('l’objectif en grammes est la somme des 3 macros', () => {
    expect(goalGrams(goal)).toBe(350);
    expect(goalGrams({})).toBe(0);
  });

  test('la barre la plus haute vaut la hauteur de la zone quand elle dépasse l’objectif', () => {
    const days = [
      { dateKey: '2026-05-01', label: 'V', protein: 100, carbs: 300, fat: 100 },
      { dateKey: '2026-05-02', label: 'S', protein: 50, carbs: 100, fat: 50 },
    ];
    const { bars, max } = buildMacroBars(days, goal, 100);
    expect(max).toBe(500);
    const h = bars[0].heights;
    expect(h.protein + h.carbs + h.fat).toBe(100);
    expect(bars[1].total).toBe(200);
  });

  test('un jour sans repas est marqué vide', () => {
    const { bars } = buildMacroBars([{ dateKey: '2026-05-03', label: 'D', protein: 0, carbs: 0, fat: 0 }], goal, 100);
    expect(bars[0].empty).toBe(true);
    expect(bars[0].heights).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });

  test('la ligne d’objectif est placée proportionnellement', () => {
    const { goalHeight, goalTotal } = buildMacroBars([{ dateKey: 'a', label: 'L', protein: 70, carbs: 140, fat: 35 }], goal, 100);
    expect(goalTotal).toBe(350);
    expect(goalHeight).toBe(100);
  });

  test('valeurs absentes ou négatives traitées comme 0, sans plantage', () => {
    const { bars } = buildMacroBars([{ dateKey: 'a', label: 'L', protein: -5, carbs: undefined, fat: 'x' }], undefined, 100);
    expect(bars[0].total).toBe(0);
    expect(buildMacroBars([], goal).bars).toEqual([]);
  });
});
