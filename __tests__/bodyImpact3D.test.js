import { getZoneColor } from '../src/components/today/BodyImpact3D';
import { lightColors } from '../src/theme/tokens';

jest.mock('react-native-webview', () => ({ WebView: () => null }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

describe('BodyImpact3D - getZoneColor', () => {
  test('retourne la couleur primaire quand l objectif est atteint (>= 85%)', () => {
    expect(getZoneColor(0.9, lightColors)).toBe(lightColors.primary);
  });

  test('retourne accent quand la progression est en cours (45% a 84%)', () => {
    expect(getZoneColor(0.6, lightColors)).toBe(lightColors.accent);
  });

  test('retourne hairline quand l apport est faible (< 45%)', () => {
    expect(getZoneColor(0.2, lightColors)).toBe(lightColors.hairline);
  });

  test('retourne overGoal en cas de depassement sur une limite (> 105%)', () => {
    expect(getZoneColor(1.12, lightColors, true)).toBe(lightColors.overGoal);
  });
});
