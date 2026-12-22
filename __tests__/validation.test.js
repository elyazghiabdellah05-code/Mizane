import {
  parseNumber,
  validateName,
  validateEmail,
  validatePassword,
  validateConfirm,
  passwordStrength,
  validateBarcode,
  validateWeight,
} from '../src/utils/validation';
import { buildCsv, safeText } from '../src/components/profile/exportCsv';

describe('validation', () => {
  test('parseNumber accepte la virgule décimale', () => {
    expect(parseNumber('12,5')).toBe(12.5);
    expect(parseNumber('')).toBeNaN();
    expect(parseNumber('abc')).toBeNaN();
  });

  test('nom et e-mail', () => {
    expect(validateName('')).toBeTruthy();
    expect(validateName('A')).toBeTruthy();
    expect(validateName('Sara')).toBeNull();
    expect(validateEmail('pas-un-mail')).toBeTruthy();
    expect(validateEmail('sara@exemple.ma')).toBeNull();
  });

  test('mot de passe : 8 caractères minimum et confirmation', () => {
    expect(validatePassword('court')).toMatch(/8/);
    expect(validatePassword('longenough1')).toBeNull();
    expect(validateConfirm('abc12345', 'autre')).toBeTruthy();
    expect(validateConfirm('abc12345', 'abc12345')).toBeNull();
  });

  test('force du mot de passe', () => {
    expect(passwordStrength('').level).toBe(0);
    expect(passwordStrength('abc').level).toBe(1);
    expect(passwordStrength('Abcdefgh1!xyz').level).toBe(3);
  });

  test('code-barres et poids', () => {
    expect(validateBarcode('123')).toBeTruthy();
    expect(validateBarcode('3017620422003')).toBeNull();
    expect(validateWeight('10')).toBeTruthy();
    expect(validateWeight('72,5')).toBeNull();
  });
});

describe('export CSV', () => {
  test('neutralise les formules', () => {
    expect(safeText('=SUM(A1)')).toBe('"\'=SUM(A1)"');
    expect(safeText('+1')).toBe('"\'+1"');
    expect(safeText('Pain "complet"')).toBe('"Pain ""complet"""');
  });

  test('contient sucres et sel', () => {
    const csv = buildCsv([
      { loggedAt: '2026-12-20', mealType: 'lunch', name: '@x', grams: 100, nutrients: { kcal: 200, protein: 5, carbs: 30, fat: 4, sugar: 8, salt: 1.2 } },
    ]);
    const [header, row] = csv.split('\n');
    expect(header).toContain('sucres_g');
    expect(header).toContain('sel_g');
    expect(row).toContain('"\'@x"');
    expect(row.endsWith(',8,1.2,0')).toBe(true);
  });
});
