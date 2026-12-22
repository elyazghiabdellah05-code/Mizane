import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';

// Champ de formulaire : libellé, saisie, message d'erreur sous le champ.
// `secure` ajoute le bouton « œil » pour afficher/masquer un mot de passe.
export default function FormField({ label, error, secure = false, inputRef, style, hint, ...inputProps }) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);

  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.box,
          { backgroundColor: colors.field, borderColor: error ? colors.overGoal : colors.fieldBorder },
        ]}
      >
        <TextInput
          ref={inputRef}
          style={[typography.body, styles.input, { color: colors.label }]}
          placeholderTextColor={colors.secondaryLabel}
          secureTextEntry={secure && !visible}
          autoCorrect={secure ? false : undefined}
          spellCheck={secure ? false : undefined}
          accessibilityLabel={label}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            style={styles.eye}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.secondaryLabel} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.footnote, { color: colors.overGoal, marginTop: spacing.xs }]}
        >
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.xs }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    marginTop: spacing.xs,
    minHeight: 48,
  },
  input: { flex: 1, paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.sm },
  eye: { paddingHorizontal: spacing.sm + 2, minHeight: 44, justifyContent: 'center' },
});
