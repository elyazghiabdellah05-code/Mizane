import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

const CUPS = 8;

export default function WaterTracker({ cups = 0, onChange }) {
  const { colors } = useTheme();

  const handlePress = (index) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = index + 1 === cups ? index : index + 1;
    onChange(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <Text style={[typography.footnote, { color: colors.secondaryLabel, letterSpacing: 0.8 }]}>
          EAU
        </Text>
        <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
          {cups} / {CUPS} verres
        </Text>
      </View>
      <View style={styles.cupsRow}>
        {Array.from({ length: CUPS }, (_, i) => {
          const filled = i < cups;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Définir l'eau à ${i + 1} verres`}
              onPress={() => handlePress(i)}
              style={({ pressed }) => [
                styles.cup,
                {
                  borderColor: colors.rule,
                  backgroundColor: filled ? colors.primary : 'transparent',
                },
                pressed && styles.pressed,
              ]}
            />
          );
        })}
      </View>
      <Rule weight="hairline" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cupsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  cup: {
    flex: 1,
    height: 28,
    borderWidth: 1,
  },
  pressed: { opacity: 0.6 },
});