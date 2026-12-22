import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import { buildMacroBars } from '../utils/macroChart';
import { formatMonthDayFr } from '../utils/nutrition';

const BAR_AREA = 100;
const SHOW_LABELS_UP_TO = 7;

// Barres empilées par jour : protéines, glucides, lipides (en grammes).
export default function MacroChart({ days, goal }) {
  const { colors } = useTheme();
  const { bars, goalTotal, goalHeight } = useMemo(() => buildMacroBars(days, goal, BAR_AREA), [days, goal]);

  const palette = { protein: colors.primary, carbs: colors.secondaryLabel, fat: colors.label };
  const showLabels = bars.length <= SHOW_LABELS_UP_TO;
  const first = bars[0];
  const last = bars[bars.length - 1];

  return (
    <View style={styles.wrap}>
      <Text style={[typography.footnote, styles.title, { color: colors.secondaryLabel }]}>
        MACROS PAR JOUR (g)
      </Text>

      <View
        accessible
        accessibilityLabel={`Graphique des macros par jour. ${bars
          .map((b) => `${b.label || formatMonthDayFr(b.dateKey)} : protéines ${b.protein} g, glucides ${b.carbs} g, lipides ${b.fat} g`)
          .join('. ')}`}
        style={{ height: BAR_AREA + (showLabels ? 22 : 0) }}
      >
        {goalHeight > 0 ? (
          <View style={[styles.goalLine, { bottom: (showLabels ? 22 : 0) + goalHeight, backgroundColor: colors.secondaryLabel }]} />
        ) : null}
        <View style={styles.row}>
          {bars.map((b) => (
            <View key={b.dateKey} style={styles.col}>
              <View style={[styles.slot, { height: BAR_AREA }]}>
                {b.empty ? (
                  <View style={{ width: '70%', height: 2, backgroundColor: colors.hairline }} />
                ) : (
                  <View style={{ width: '70%' }}>
                    <View style={{ height: b.heights.fat, backgroundColor: palette.fat }} />
                    <View style={{ height: b.heights.carbs, backgroundColor: palette.carbs }} />
                    <View style={{ height: b.heights.protein, backgroundColor: palette.protein }} />
                  </View>
                )}
              </View>
              {showLabels ? (
                <Text style={[typography.footnote, styles.label, { color: colors.label }]}>{b.label}</Text>
              ) : null}
            </View>
          ))}
        </View>
      </View>

      {!showLabels && first && last ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.xs }]}>
          Du {formatMonthDayFr(first.dateKey)} au {formatMonthDayFr(last.dateKey)}
        </Text>
      ) : null}

      <View style={styles.legend}>
        {[
          ['Protéines', palette.protein],
          ['Glucides', palette.carbs],
          ['Lipides', palette.fat],
        ].map(([name, color]) => (
          <View key={name} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: color }]} />
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{name}</Text>
          </View>
        ))}
      </View>
      {goalTotal > 0 ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
          Ligne : objectif de {goalTotal} g au total
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  title: { letterSpacing: 0.8, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { flex: 1, alignItems: 'center' },
  slot: { justifyContent: 'flex-end', alignItems: 'center', width: '100%' },
  label: { marginTop: spacing.xs },
  goalLine: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, opacity: 0.8 },
  legend: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, marginBottom: spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 10, height: 10 },
});
