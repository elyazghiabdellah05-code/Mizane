import React, { useState } from 'react';
import { Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import FormModal from './FormModal';

// Fenêtre de restauration : on colle le texte de la sauvegarde, puis on confirme.
export default function RestoreModal({ visible, onClose, onSubmit }) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const close = () => {
    setText('');
    setError('');
    onClose();
  };

  const confirm = () => {
    const message = onSubmit(text);
    if (message) setError(message);
    else close();
  };

  return (
    <FormModal
      visible={visible}
      title="Restaurer une sauvegarde"
      description="Collez ici le texte de la sauvegarde. Vos repas, produits et objectifs actuels seront remplacés."
      confirmLabel="Restaurer"
      onConfirm={confirm}
      onClose={close}
      danger
    >
      <TextInput
        value={text}
        onChangeText={(v) => {
          setText(v);
          setError('');
        }}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        placeholder='{ "app": "mizane", … }'
        placeholderTextColor={colors.secondaryLabel}
        accessibilityLabel="Texte de la sauvegarde"
        style={[
          typography.footnote,
          styles.input,
          { color: colors.label, backgroundColor: colors.field, borderColor: colors.fieldBorder },
        ]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[typography.footnote, styles.error, { color: colors.overGoal }]}>
          {error}
        </Text>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 180,
    maxHeight: 280,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  error: { marginBottom: spacing.md },
});
