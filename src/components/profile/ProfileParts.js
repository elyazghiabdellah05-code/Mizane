import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import Rule from '../Rule';

export function SectionTitle({ children }) {
  const { colors } = useTheme();
  return (
    <>
      <Text style={[typography.footnote, styles.section, { color: colors.secondaryLabel }]}>{children}</Text>
      <Rule weight="thick" />
    </>
  );
}

// Ligne cliquable (ou statique si onPress est absent) : libellé à gauche, valeur à droite.
export function Row({ label, value, onPress, chevron = false, right, destructive = false }) {
  const { colors } = useTheme();
  const content = (
    <>
      <Text style={[typography.body, styles.label, { color: destructive ? colors.overGoal : colors.label }]}>{label}</Text>
      <View style={styles.right}>
        {value ? <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>{value}</Text> : null}
        {right}
        {chevron ? <Ionicons name="chevron-forward" size={16} color={colors.secondaryLabel} /> : null}
      </View>
    </>
  );
  return (
    <View>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={value ? `${label}, ${value}` : label}
          onPress={onPress}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.row}>{content}</View>
      )}
      <Rule weight="hairline" />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.lg, marginBottom: spacing.xs, letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingVertical: spacing.sm },
  label: { flexShrink: 1, paddingRight: spacing.sm },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.6 },
});
