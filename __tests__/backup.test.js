import { buildBackup, parseBackup } from '../src/utils/backup';

const state = {
  goal: { kcal: 2000, protein: 120, carbs: 220, fat: 65 },
  meals: [
    {
      id: 'm1',
      name: 'Pomme',
      loggedAt: '2026-05-01T08:00:00.000Z',
      grams: 100,
      nutrients: { kcal: 52, protein: 0.3, carbs: 14, fat: 0.2 },
    },
  ],
  products: { 123: { barcode: '123', name: 'Pomme', custom: true } },
  waterByDate: { '2026-05-01': 5 },
  favorites: ['123'],
  weightLog: [{ dateKey: '2026-05-01', kg: 70.5 }],
  combos: [],
  weightGoal: 68,
  pendingLookups: ['999'],
  reminders: { hydration: true, meals: true },
};

describe('sauvegarde / restauration', () => {
  test('une sauvegarde se relit à l’identique', () => {
    const result = parseBackup(buildBackup(state));
    expect(result.ok).toBe(true);
    expect(result.data.meals).toEqual(state.meals);
    expect(result.data.goal).toEqual(state.goal);
    expect(result.data.weightGoal).toBe(68);
    expect(result.summary).toEqual({ meals: 1, products: 1, weights: 1 });
  });

  test('la sauvegarde ne contient ni file d’attente ni rappels', () => {
    const json = JSON.parse(buildBackup(state));
    expect(json.data.pendingLookups).toBeUndefined();
    expect(json.data.reminders).toBeUndefined();
  });

  test('texte vide ou invalide refusé avec un message', () => {
    expect(parseBackup('').ok).toBe(false);
    expect(parseBackup('pas du json').ok).toBe(false);
    expect(parseBackup('{"a":1}').ok).toBe(false);
  });

  test('un repas invalide annule toute la restauration', () => {
    const bad = JSON.parse(buildBackup(state));
    bad.data.meals.push({ id: 5 });
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });

  test('mauvaise version refusée', () => {
    const old = JSON.parse(buildBackup(state));
    old.version = 99;
    expect(parseBackup(JSON.stringify(old)).ok).toBe(false);
  });

  test('l’eau est ramenée entre 0 et 12 et les clés dangereuses ignorées', () => {
    const custom = JSON.parse(buildBackup(state));
    custom.data.waterByDate = { '2026-05-02': 99, '2026-05-03': -4 };
    const text = JSON.stringify(custom).replace('"products":{', '"products":{"__proto__":{"name":"x"},');
    const result = parseBackup(text);
    expect(result.ok).toBe(true);
    expect(result.data.waterByDate).toEqual({ '2026-05-02': 12, '2026-05-03': 0 });
    expect(Object.keys(result.data.products)).toEqual(['123']);
  });
});
