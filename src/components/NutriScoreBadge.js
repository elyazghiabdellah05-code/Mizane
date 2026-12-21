import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';

const GRADES = [
  { g: 'A', bg: '#038141', fg: '#FFFFFF' },
  { g: 'B', bg: '#85BB2F', fg: '#1B2A22' },
  { g: 'C', bg: '#FECB02', fg: '#1B2A22' },
  { g: 'D', bg: '#EE8100', fg: '#1B2A22' },
  { g: 'E', bg: '#E63E11', fg: '#FFFFFF' },
];

// Échelle A à E avec la note du produit mise en évidence, ou « non disponible ».
export default function NutriScoreBadge({ grade }) {
  const { colors } = useTheme();
  if (!grade) {
    return (
      <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Nutri-Score non disponible</Text>
    );
  }
  return (
    <View accessible accessibilityLabel={`Nutri-Score ${grade}`} style={styles.row}>
      <Text style={[typography.footnote, { color: colors.secondaryLabel, marginRight: spacing.sm }]}>Nutri-Score</Text>
      {GRADES.map((item) => {
        const active = item.g === grade;
        return (
          <View
            key={item.g}
            style={[
              styles.cell,
              { backgroundColor: item.bg, opacity: active ? 1 : 0.35 },
              active && styles.active,
              active && { borderColor: colors.label },
            ]}
          >
            <Text style={[styles.letter, { color: item.fg }, active && styles.letterActive]}>{item.g}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  cell: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  active: { width: 30, height: 30, borderWidth: 2, borderRadius: 4 },
  letter: { fontSize: 12, fontWeight: '700' },
  letterActive: { fontSize: 16 },
});
