import { buildReportHtml, escapeHtml, selectMeals, groupByDay, periodRange } from '../src/utils/pdfReport';

const now = new Date('2026-05-10T12:00:00');
const meal = (id, iso, name, kcal, extra = {}) => ({
  id,
  name,
  loggedAt: iso,
  grams: 100,
  mealType: 'lunch',
  nutrients: { kcal, protein: 10, carbs: 20, fat: 5 },
  ...extra,
});
const meals = [
  meal('a', '2026-05-10T12:30:00', 'Riz', 300),
  meal('b', '2026-05-10T08:00:00', 'Pain', 200, { mealType: 'breakfast' }),
  meal('c', '2026-05-01T09:00:00', 'Vieux repas', 500),
];
const base = {
  user: { name: 'Sara', email: 'sara@mail.com' },
  goal: { kcal: 2000, protein: 120, carbs: 220, fat: 65 },
  weightGoal: 68,
  weightLog: [{ dateKey: '2026-05-09', kg: 70 }],
  meals,
  now,
};

describe('rapport PDF', () => {
  test('escapeHtml neutralise les caractères dangereux', () => {
    expect(escapeHtml('<script>"a" & \'b\'</script>')).toBe('&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
  });

  test('la période 7 jours exclut les repas plus anciens, « tout » les garde', () => {
    expect(selectMeals(meals, '7', now).map((m) => m.id).sort()).toEqual(['a', 'b']);
    expect(selectMeals(meals, 'all', now)).toHaveLength(3);
    expect(periodRange('7', now)).toMatchObject({ from: '2026-05-04', to: '2026-05-10' });
  });

  test('les repas sont groupés par jour, triés par heure, avec le total', () => {
    const days = groupByDay(meals);
    expect(days.map((d) => d.dateKey)).toEqual(['2026-05-01', '2026-05-10']);
    expect(days[1].meals.map((m) => m.id)).toEqual(['b', 'a']);
    expect(days[1].kcal).toBe(500);
  });

  test('le HTML contient le profil, les objectifs et les repas', () => {
    const html = buildReportHtml({ ...base, period: '7' });
    expect(html).toContain('Sara');
    expect(html).toContain('sara@mail.com');
    expect(html).toContain('2000 kcal');
    expect(html).toContain('Riz');
    expect(html).toContain('Petit-déjeuner');
    expect(html).not.toContain('Vieux repas');
    expect(html).toContain('68 kg');
  });

  test('un nom de produit piégé ne casse pas le document', () => {
    const html = buildReportHtml({ ...base, meals: [meal('x', '2026-05-10T10:00:00', '<img src=x onerror=alert(1)>', 100)] });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });

  test('sans repas, le rapport l’indique sans planter', () => {
    const html = buildReportHtml({ ...base, meals: [], weightLog: [], weightGoal: null });
    expect(html).toContain('Aucun repas enregistré');
  });
});
