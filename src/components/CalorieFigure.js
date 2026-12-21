import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, AccessibilityInfo, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

export default function CalorieFigure({ eaten = 0, goal = 2000 }) {
  const { colors } = useTheme();
  const safeGoal = Math.max(1, goal);
  const diff = safeGoal - eaten;
  const isOver = diff < 0;
  const targetPct = Math.min(100, Math.round((eaten / safeGoal) * 100));
  const tone = isOver ? colors.overGoal : colors.label;
  const barTone = isOver ? colors.overGoal : colors.primary;

  const progress = useRef(new Animated.Value(targetPct)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(targetPct);
    } else {
      Animated.timing(progress, {
        toValue: targetPct,
        duration: 280,
        useNativeDriver: false,
      }).start();
    }
  }, [targetPct, reduceMotion, progress]);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.wrap}>
      <Rule weight="thick" />
      <View style={styles.topRow}>
        <Text style={[typography.footnote, { color: colors.secondaryLabel, letterSpacing: 0.8 }]}>
          CALORIES
        </Text>
        <View style={styles.statusRow}>
          {isOver && <Ionicons name="alert-circle-outline" size={15} color={colors.overGoal} />}
          <Text
            style={[
              typography.footnote,
              typography.tabular,
              { color: isOver ? colors.overGoal : colors.secondaryLabel },
            ]}
          >
            {isOver ? `${Math.abs(diff)} kcal en trop` : `${diff} kcal restantes`}
          </Text>
        </View>
      </View>

      <Text style={[typography.numericDisplay, { color: tone }]}>{eaten}</Text>

      <View style={[styles.track, { backgroundColor: colors.hairline }]}>
        <Animated.View style={[styles.fill, { width: widthInterpolated, backgroundColor: barTone }]} />
      </View>

      <View style={styles.scaleRow}>
        <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>0</Text>
        <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
          Objectif {safeGoal}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  track: { height: 6, width: '100%', marginTop: spacing.sm, overflow: 'hidden' },
  fill: { height: 6 },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
});