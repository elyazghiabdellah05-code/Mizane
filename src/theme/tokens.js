import { Platform } from 'react-native';

// Thème « Papier vert » : papier crème, encre vert très foncé, vert forêt pour la
// progression, rouge brique réservé aux dépassements, orange pour le scan.
export const lightColors = {
  background: '#F4F1E8',
  elevated: '#FBFAF5',
  label: '#1B2A22',
  secondaryLabel: '#5B665E',
  rule: '#1B2A22',
  hairline: '#D6D1C2',
  primary: '#2F6B4F',
  onPrimary: '#F4F1E8',
  accent: '#D9622B',
  overGoal: '#B8402A',
  underweight: '#1B2A22',
  inverseLabel: '#F4F1E8',
  field: '#FBFAF5',
  fieldBorder: '#C9C3B1',
};

export const darkColors = {
  background: '#141A16',
  elevated: '#1B231E',
  label: '#EDEBE3',
  secondaryLabel: '#A3ADA5',
  rule: '#4A5A4F',
  hairline: '#2D3A32',
  primary: '#6FB892',
  onPrimary: '#10231A',
  accent: '#EE8650',
  overGoal: '#F08A6E',
  underweight: '#EDEBE3',
  inverseLabel: '#141A16',
  field: '#1B231E',
  fieldBorder: '#3A4A40',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

// Polices du système (aucune police à installer) : serif pour les titres.
export const serifFamily = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

export const typography = {
  largeTitle: { fontFamily: serifFamily, fontSize: 32, fontWeight: '600', lineHeight: 39 },
  title: { fontFamily: serifFamily, fontSize: 26, fontWeight: '500', lineHeight: 32 },
  headline: { fontSize: 17, fontWeight: '600', lineHeight: 22 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 22 },
  footnote: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  numericDisplay: {
    fontSize: 52,
    fontWeight: '500',
    lineHeight: 58,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  tabular: { fontVariant: ['tabular-nums'] },
};
