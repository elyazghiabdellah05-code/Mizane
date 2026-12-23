import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

const SUGAR_CAP = 50;
const SALT_CAP = 5;

export default function LimitsRow({ meals = [] }) {
  const { colors } = useTheme();
  const sugar = Math.round(
    meals.reduce((sum, m) => sum + (Number(m.nutrients?.sugar) || 0), 0) * 10
  ) / 10;
  const salt = Math.round(
    meals.reduce((sum, m) => sum + (Number(m.nutrients?.salt) || 0), 0) * 10
  ) / 10;

  const sugarOver = sugar > SUGAR_CAP;
  const saltOver = salt > SALT_CAP;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.item}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Sucre</Text>
          <View style={styles.valRow}>
            {sugarOver && <Ionicons name="alert-circle-outline" size={14} color={colors.overGoal} />}
            <Text
              style={[
                typography.footnote,
                typography.tabular,
                { color: sugarOver ? colors.overGoal : colors.label },
              ]}
            >
              {sugar} / {SUGAR_CAP} g{sugarOver ? ' (dépassé)' : ''}
            </Text>
          </View>
        </View>
        <View style={styles.item}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Sel</Text>
          <View style={styles.valRow}>
            {saltOver && <Ionicons name="alert-circle-outline" size={14} color={colors.overGoal} />}
            <Text
              style={[
                typography.footnote,
                typography.tabular,
                { color: saltOver ? colors.overGoal : colors.label },
              ]}
            >
              {salt} / {SALT_CAP} g{saltOver ? ' (dépassé)' : ''}
            </Text>
          </View>
        </View>
      </View>
      <Rule weight="hairline" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
  },
  item: { gap: 2 },
  valRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});