import React from 'react';
import { Pressable, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';

// variant : 'primary' (vert plein), 'outline' (contour neutre), 'danger' (rouge, action destructrice).
export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
  accessibilityLabel,
}) {
  const { colors } = useTheme();
  const inactive = disabled || loading;

  let backgroundColor = colors.primary;
  let textColor = colors.onPrimary;
  let borderColor = colors.primary;
  if (variant === 'outline') {
    backgroundColor = 'transparent';
    textColor = colors.label;
    borderColor = colors.label;
  } else if (variant === 'danger') {
    backgroundColor = 'transparent';
    textColor = colors.overGoal;
    borderColor = colors.overGoal;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor, borderColor },
        inactive && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[typography.headline, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
});
