import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../theme/tokens';

// Sélecteur à segments : options = [{ key, label }].
export default function Segmented({ options, value, onChange, style }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderColor: colors.fieldBorder }, style]}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.key)}
            style={[styles.segment, active && { backgroundColor: colors.primary }]}
          >
            <Text
              numberOfLines={1}
              style={[typography.footnote, { color: active ? colors.onPrimary : colors.label, fontWeight: active ? '600' : '400' }]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: 6, overflow: 'hidden' },
  segment: { flex: 1, minHeight: 40, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
