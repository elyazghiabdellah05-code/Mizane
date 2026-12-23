import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useNutrition } from '../../context/NutritionContext';
import { validateName, validatePassword, validateConfirm } from '../../utils/validation';
import { feedbackError, feedbackSuccess } from '../../utils/feedback';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import FormModal from './FormModal';
import { SectionTitle, Row } from './ProfileParts';
import { showAlert } from '../../utils/alert';

export default function AccountSection() {
  const { colors } = useTheme();
  const { user, signOut, updateName, changePassword, deleteAccount } = useAuth();
  const { showToast } = useNutrition();
  const [dialog, setDialog] = useState(null); // 'name' | 'password' | 'delete'
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const open = (kind) => {
    setValues(kind === 'name' ? { name: user?.name || '' } : {});
    setErrors({});
    setDialog(kind);
  };
  const close = () => setDialog(null);
  const set = (key) => (v) => {
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const confirmName = async () => {
    const error = validateName(values.name);
    if (error) { feedbackError(); return setErrors({ name: error }); }
    setBusy(true);
    const r = await updateName(values.name);
    setBusy(false);
    if (!r.ok) { feedbackError(); return setErrors({ name: r.error }); }
    feedbackSuccess();
    showToast('Nom modifié');
    close();
  };

  const confirmPassword = async () => {
    const found = {
      current: values.current ? null : 'Saisissez votre mot de passe actuel.',
      next: validatePassword(values.next),
      confirm: validateConfirm(values.next, values.confirm),
    };
    if (found.current || found.next || found.confirm) { feedbackError(); return setErrors(found); }
    setBusy(true);
    const r = await changePassword({ current: values.current, next: values.next, confirm: values.confirm });
    setBusy(false);
    if (!r.ok) { feedbackError(); return setErrors(r.field ? { [r.field]: r.error } : { form: r.error }); }
    feedbackSuccess();
    showToast('Mot de passe modifié');
    close();
  };

  const confirmDelete = async () => {
    if (!values.password) { feedbackError(); return setErrors({ password: 'Saisissez votre mot de passe.' }); }
    setBusy(true);
    const r = await deleteAccount(values.password);
    setBusy(false);
    if (!r.ok) { feedbackError(); return setErrors({ password: r.error }); }
    feedbackSuccess();
    // Le compte n'existe plus : la navigation revient seule à l'écran de connexion.
  };

  const askSignOut = () => {
    showAlert('Se déconnecter', 'Vos données restent sur cet appareil.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', onPress: signOut },
    ]);
  };

  return (
    <View>
      <SectionTitle>Compte</SectionTitle>
      <Row label="Nom" value={user?.name} chevron onPress={() => open('name')} />
      <Row label="E-mail" value={user?.email} />
      <Row label="Changer le mot de passe" chevron onPress={() => open('password')} />

      <PrimaryButton title="Se déconnecter" variant="outline" onPress={askSignOut} style={styles.btn} />
      <PrimaryButton
        title="Supprimer mon compte et mes données"
        variant="danger"
        onPress={() => open('delete')}
        style={styles.btn}
      />

      <FormModal visible={dialog === 'name'} title="Modifier le nom" confirmLabel="Enregistrer" onConfirm={confirmName} onClose={close} loading={busy}>
        <FormField label="Nom" value={values.name || ''} onChangeText={set('name')} error={errors.name} autoCapitalize="words" autoComplete="name" textContentType="name" />
      </FormModal>

      <FormModal visible={dialog === 'password'} title="Changer le mot de passe" confirmLabel="Modifier" onConfirm={confirmPassword} onClose={close} loading={busy}>
        <FormField label="Mot de passe actuel" value={values.current || ''} onChangeText={set('current')} error={errors.current} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
        <FormField label="Nouveau mot de passe" value={values.next || ''} onChangeText={set('next')} error={errors.next} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" hint="8 caractères minimum." />
        <FormField label="Confirmer le nouveau mot de passe" value={values.confirm || ''} onChangeText={set('confirm')} error={errors.confirm} secure autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        {errors.form ? <Text accessibilityLiveRegion="polite" style={[typography.footnote, styles.err, { color: colors.overGoal }]}>{errors.form}</Text> : null}
      </FormModal>

      <FormModal
        visible={dialog === 'delete'}
        title="Supprimer mon compte"
        description="Votre compte, votre journal et vos produits seront effacés de cet appareil. Cette action est irréversible."
        confirmLabel="Supprimer définitivement"
        onConfirm={confirmDelete}
        onClose={close}
        loading={busy}
        danger
      >
        <FormField label="Mot de passe" value={values.password || ''} onChangeText={set('password')} error={errors.password} secure autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      </FormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { marginTop: spacing.md },
  err: { marginBottom: spacing.sm },
});
