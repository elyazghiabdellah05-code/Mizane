import { buildCsv, safeText } from '../src/components/profile/exportCsv';

describe('exportCsv', () => {
  test('safeText neutralizes spreadsheet formulas, escapes quotes, and strips newlines', () => {
    expect(safeText('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(safeText('+1')).toBe('"\'+1"');
    expect(safeText('-5')).toBe('"\'-5"');
    expect(safeText('@cmd')).toBe('"\'@cmd"');
    expect(safeText('Pain "maison"\nligne 2')).toBe('"Pain ""maison"" ligne 2"');
  });

  test('buildCsv outputs header and rows including fibres_g', () => {
    const csv = buildCsv([
      {
        loggedAt: '2026-12-22T12:30:00Z',
        mealType: 'lunch',
        name: 'Harira marocaine',
        grams: 300,
        nutrients: { kcal: 204, protein: 9.9, carbs: 27.6, fat: 4.5, sugar: 4.8, salt: 2.4, fiber: 6 },
      },
      {
        loggedAt: '2026-12-22T16:00:00Z',
        mealType: 'snack',
        name: 'Ajout manuel',
        grams: 100,
        nutrients: { kcal: 150, protein: 5, carbs: 20, fat: 5 },
      },
    ]);

    const lines = csv.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('date,repas,nom,grammes,kcal,proteines_g,glucides_g,lipides_g,sucres_g,sel_g,fibres_g');
    expect(lines[1].endsWith(',4.8,2.4,6')).toBe(true);
    expect(lines[2].endsWith(',0,0,0')).toBe(true);
  });
});
