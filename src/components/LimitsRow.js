import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { dailyMicros } from '../utils/nutrition';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

const SUGAR_CAP = 50;
const SALT_CAP = 5;
const FIBER_TARGET = 25;

export default function LimitsRow({ meals = [] }) {
  const { colors } = useTheme();
  const { sugar, salt, fiber } = dailyMicros(meals);

  const sugarOver = sugar > SUGAR_CAP;
  const saltOver = salt > SALT_CAP;
  const fiberMet = fiber >= FIBER_TARGET;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.item}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Sucre</Text>
          <View style={styles.valRow}>
            {sugarOver && <Ionicons name="alert-circle-outline" size={13} color={colors.overGoal} />}
            <Text
              style={[
                typography.footnote,
                typography.tabular,
                { color: sugarOver ? colors.overGoal : colors.label },
              ]}
            >
              {sugar} / {SUGAR_CAP} g
            </Text>
          </View>
          {sugarOver ? (
            <Text style={[typography.footnote, styles.badge, { color: colors.overGoal }]}>dépassé</Text>
          ) : null}
        </View>

        <View style={[styles.item, styles.itemCenter]}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Sel</Text>
          <View style={styles.valRow}>
            {saltOver && <Ionicons name="alert-circle-outline" size={13} color={colors.overGoal} />}
            <Text
              style={[
                typography.footnote,
                typography.tabular,
                { color: saltOver ? colors.overGoal : colors.label },
              ]}
            >
              {salt} / {SALT_CAP} g
            </Text>
          </View>
          {saltOver ? (
            <Text style={[typography.footnote, styles.badge, { color: colors.overGoal }]}>dépassé</Text>
          ) : null}
        </View>

        <View style={[styles.item, styles.itemEnd]}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Fibres</Text>
          <View style={styles.valRow}>
            {fiberMet && <Ionicons name="checkmark-circle-outline" size={13} color={colors.primary} />}
            <Text
              style={[
                typography.footnote,
                typography.tabular,
                { color: fiberMet ? colors.primary : colors.label },
              ]}
            >
              {fiber} / {FIBER_TARGET} g
            </Text>
          </View>
          {fiberMet ? (
            <Text style={[typography.footnote, styles.badge, { color: colors.primary }]}>atteint</Text>
          ) : null}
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
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  item: { flex: 1, gap: 2, alignItems: 'flex-start' },
  itemCenter: { alignItems: 'center' },
  itemEnd: { alignItems: 'flex-end' },
  valRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  badge: { fontSize: 11, fontWeight: '600' },
});
