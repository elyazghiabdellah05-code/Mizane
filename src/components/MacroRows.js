import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, AccessibilityInfo, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

function AnimatedBar({ pct, trackColor, fillColor, reduceMotion }) {
  const anim = useRef(new Animated.Value(pct)).current;

  useEffect(() => {
    if (reduceMotion) {
      anim.setValue(pct);
    } else {
      Animated.timing(anim, {
        toValue: pct,
        duration: 240,
        useNativeDriver: false,
      }).start();
    }
  }, [pct, reduceMotion, anim]);

  const width = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.track, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.fill, { width, backgroundColor: fillColor }]} />
    </View>
  );
}

export default function MacroRows({ totals, goal }) {
  const { colors } = useTheme();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const rows = [
    { key: 'Protéines', value: totals.protein, target: goal.protein },
    { key: 'Glucides', value: totals.carbs, target: goal.carbs },
    { key: 'Lipides', value: totals.fat, target: goal.fat },
  ];

  return (
    <View style={styles.wrap}>
      <Rule weight="regular" />
      {rows.map((row, idx) => {
        const pct = Math.min(100, Math.round((row.value / Math.max(1, row.target)) * 100));
        return (
          <View key={row.key}>
            <View style={styles.row}>
              <Text style={[typography.body, styles.label, { color: colors.label }]}>{row.key}</Text>
              <AnimatedBar
                pct={pct}
                trackColor={colors.hairline}
                fillColor={colors.primary}
                reduceMotion={reduceMotion}
              />
              <Text style={[typography.footnote, typography.tabular, styles.value, { color: colors.label }]}>
                {row.value} / {row.target} g
              </Text>
            </View>
            <Rule weight={idx === rows.length - 1 ? 'regular' : 'hairline'} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  label: { width: 84 },
  track: { flex: 1, height: 4, overflow: 'hidden' },
  fill: { height: 4 },
  value: { width: 88, textAlign: 'right' },
});