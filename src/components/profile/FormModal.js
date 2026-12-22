import React from 'react';
import { Modal, View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import PrimaryButton from '../PrimaryButton';

// Fenêtre de formulaire simple : titre, contenu, bouton principal et « Annuler ».
export default function FormModal({
  visible,
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  loading = false,
  danger = false,
  children,
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView style={styles.root} enabled={Platform.OS !== 'ios'}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
            <Text style={[typography.title, { color: colors.label }]}>{title}</Text>
            {description ? (
              <Text style={[typography.body, styles.desc, { color: colors.secondaryLabel }]}>{description}</Text>
            ) : (
              <View style={styles.gap} />
            )}
            {children}
            <PrimaryButton
              title={confirmLabel}
              onPress={onConfirm}
              loading={loading}
              variant={danger ? 'danger' : 'primary'}
            />
            <PrimaryButton title="Annuler" onPress={onClose} variant="outline" style={styles.cancel} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg },
  desc: { marginTop: spacing.xs, marginBottom: spacing.lg },
  gap: { height: spacing.lg },
  cancel: { marginTop: spacing.sm },
});
