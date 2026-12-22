import { copySourceDays, copyMealsToDay, sourceDayLabel } from '../src/utils/copyMeals';

const meal = (id, iso, kcal) => ({ id, name: id, loggedAt: iso, mealType: 'lunch', nutrients: { kcal } });
const meals = [
  meal('a', '2026-05-09T08:30:00', 200),
  meal('b', '2026-05-09T13:00:00', 400),
  meal('c', '2026-05-07T19:00:00', 600),
  meal('d', '2026-05-10T09:00:00', 100), // le jour cible lui-même
  meal('e', '2026-05-11T09:00:00', 100), // futur
  meal('f', '2026-04-01T09:00:00', 100), // trop ancien
];

describe('copie de repas', () => {
  test('les jours sources sont ceux d’avant le jour cible, du plus récent au plus ancien', () => {
    const days = copySourceDays(meals, '2026-05-10');
    expect(days.map((d) => d.dateKey)).toEqual(['2026-05-09', '2026-05-07']);
    expect(days[0]).toEqual({ dateKey: '2026-05-09', count: 2, kcal: 600 });
  });

  test('le libellé indique « Hier » pour la veille', () => {
    expect(sourceDayLabel('2026-05-09', '2026-05-10')).toMatch(/^Hier · /);
    expect(sourceDayLabel('2026-05-07', '2026-05-10')).not.toMatch(/^Hier/);
  });

  test('les repas copiés ont de nouveaux identifiants uniques, le bon jour et l’heure d’origine', () => {
    const src = meals.slice(0, 2);
    const copies = copyMealsToDay(src, '2026-05-10', 123);
    expect(copies.map((c) => c.id)).toEqual(['copyday_123_0', 'copyday_123_1']);
    expect(new Set(copies.map((c) => c.id)).size).toBe(2);
    const first = new Date(copies[0].loggedAt);
    expect(first.getDate()).toBe(10);
    expect(first.getHours()).toBe(8);
    expect(first.getMinutes()).toBe(30);
  });

  test('les repas d’origine ne sont pas modifiés', () => {
    const src = [meal('a', '2026-05-09T08:30:00', 200)];
    copyMealsToDay(src, '2026-05-10', 1);
    expect(src[0].id).toBe('a');
    expect(src[0].loggedAt).toBe('2026-05-09T08:30:00');
  });

  test('aucune donnée : listes vides, pas d’erreur', () => {
    expect(copySourceDays([], '2026-05-10')).toEqual([]);
    expect(copyMealsToDay([], '2026-05-10')).toEqual([]);
  });
});
