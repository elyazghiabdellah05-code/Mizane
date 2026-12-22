import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, AccessibilityInfo, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';

// Message en bas d'écran : « Annuler » après une suppression, ou confirmation simple.
export default function Snackbar({ message, actionLabel, onAction, icon = true }) {
  const { colors } = useTheme();
  useEffect(() => {
    if (message && Platform.OS === 'ios') {
      const announcement = actionLabel ? `${message}. ${actionLabel}` : message;
      AccessibilityInfo.announceForAccessibility?.(announcement);
    }
  }, [message, actionLabel]);

  if (!message) return null;
  return (
    <View style={[styles.bar, { backgroundColor: colors.label }]} accessibilityLiveRegion="polite">
      {icon && !actionLabel ? (
        <Ionicons name="checkmark" size={16} color={colors.inverseLabel} style={{ marginRight: spacing.xs }} />
      ) : null}
      <Text style={[typography.footnote, styles.text, { color: colors.inverseLabel }]} numberOfLines={2}>{message}</Text>
      {actionLabel ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={styles.action}>
          <Text style={[typography.headline, { color: colors.inverseLabel }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    minHeight: 48,
    borderRadius: 6,
  },
  text: { flex: 1 },
  action: { minHeight: 44, justifyContent: 'center', paddingLeft: spacing.sm },
});
