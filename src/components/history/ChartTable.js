// Affichage de secours si le graphique ne peut pas être dessiné.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';

export default function ChartTable({ config }) {
  const { colors } = useTheme();
  const { labels, datasets } = config.data;
  return (
    <View>
      <Text style={[typography.footnote, { color: colors.secondaryLabel, marginBottom: spacing.xs }]}>
        Graphique indisponible, voici les valeurs :
      </Text>
      {labels.map((label, i) => (
        <View key={`${label}-${i}`} style={styles.row}>
          <Text style={[typography.footnote, styles.label, { color: colors.label }]}>{label}</Text>
          <Text style={[typography.footnote, typography.tabular, styles.values, { color: colors.secondaryLabel }]}>
            {datasets
              .filter((d) => d.data[i] != null)
              .map((d) => `${d.label} : ${d.data[i]}`)
              .join(' · ')}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: 2 },
  label: { width: 72 },
  values: { flex: 1 },
});
