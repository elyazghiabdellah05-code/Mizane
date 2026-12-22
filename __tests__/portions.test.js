import { getPortionPresets } from '../src/utils/portions';
import { scaleNutriments, scaleComboItems, comboTotals } from '../src/utils/nutrition';

describe('portions', () => {
  test('returns Moroccan household units for ma:* dishes including expanded catalog', () => {
    const harira = getPortionPresets({ barcode: 'ma:harira', name: 'Harira marocaine, maison', servingQuantity: 100 });
    expect(harira.some((p) => p.label === '1 bol · 300 g' && p.grams === 300)).toBe(true);

    const amlou = getPortionPresets({ barcode: 'ma:amlou', name: 'Amlou', servingQuantity: 100 });
    expect(amlou.some((p) => p.label === '1 c. à s. · 15 g' && p.grams === 15)).toBe(true);

    const dattes = getPortionPresets({ barcode: 'ma:dattes-medjool', name: 'Dattes marocaines', servingQuantity: 100 });
    expect(dattes.some((p) => p.label === '1 datte · 24 g' && p.grams === 24)).toBe(true);

    const sardines = getPortionPresets({ barcode: 'ma:sardines-grillees', name: 'Sardines grillées', servingQuantity: 100 });
    expect(sardines.some((p) => p.label === '4 sardines · 120 g' && p.grams === 120)).toBe(true);

    const meloui = getPortionPresets({ barcode: 'ma:meloui', name: 'Meloui', servingQuantity: 100 });
    expect(meloui.some((p) => p.label === '1 pièce · 110 g' && p.grams === 110)).toBe(true);
  });

  test('returns contextual units for generic foods and deduplicates weights', () => {
    const milk = getPortionPresets({ barcode: 'swiss:1', name: 'Lait entier', servingQuantity: 200 });
    const gramsList = milk.map((p) => p.grams);
    expect(new Set(gramsList).size).toBe(gramsList.length);
    expect(milk.some((p) => p.label === '1 verre · 200 g')).toBe(true);

    const yogurt = getPortionPresets({ barcode: 'swiss:2', name: 'Yogourt nature', servingQuantity: 100 });
    expect(yogurt.some((p) => p.label === '1 pot · 125 g')).toBe(true);

    const egg = getPortionPresets({ barcode: 'swiss:3', name: 'Œuf de poule, cru', servingQuantity: 100 });
    expect(egg.some((p) => p.label === '1 œuf · 60 g')).toBe(true);
  });

  test('scaleNutriments preserves 6-key shape without fiber and scales fiber when present', () => {
    const base = scaleNutriments({ kcal: 200, protein: 10, carbs: 20, fat: 5, sugar: 4, salt: 0.5 }, 50);
    expect(Object.keys(base)).toEqual(['kcal', 'protein', 'carbs', 'fat', 'sugar', 'salt']);
    expect(base.kcal).toBe(100);

    const withFiber = scaleNutriments({ kcal: 62, protein: 0.9, carbs: 13.7, fat: 0.1, sugar: 13.3, salt: 0, fiber: 1.4 }, 150);
    expect(withFiber.fiber).toBe(2.1);
  });

  test('scaleComboItems and comboTotals scale grams and macros accurately', () => {
    const items = [
      {
        name: 'Harira',
        grams: 300,
        nutrients: { kcal: 204, protein: 9.9, carbs: 27.6, fat: 4.5, sugar: 4.8, salt: 2.4 },
      },
      {
        name: 'Msemen',
        grams: 90,
        nutrients: { kcal: 284, protein: 5.6, carbs: 41.4, fat: 10.4, sugar: 1.1, salt: 0.8 },
      },
    ];
    const half = scaleComboItems(items, 0.5);
    expect(half[0].grams).toBe(150);
    expect(half[0].nutrients.kcal).toBe(102);

    const doubleTotals = comboTotals(items, 2);
    expect(doubleTotals.kcal).toBe(976);
    expect(doubleTotals.protein).toBe(31);
  });
});
