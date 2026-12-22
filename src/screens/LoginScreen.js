import React, { useEffect, useRef, useState } from 'react';
import { Text, Image, ScrollView, Pressable, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { spacing, typography } from '../theme/tokens';
import { validateEmail } from '../utils/validation';
import { feedbackError, feedbackSuccess } from '../utils/feedback';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';

function formatWait(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
}

export default function LoginScreen({ navigation }) {
  const { colors } = useTheme();
  const { login, clearError, lastEmail } = useAuth();
  const [email, setEmail] = useState(lastEmail || '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState({ count: 0, max: 5 });
  const [lockSec, setLockSec] = useState(0);
  const passwordRef = useRef(null);

  // L'adresse mémorisée arrive parfois après le premier affichage.
  useEffect(() => {
    if (lastEmail) setEmail((current) => current || lastEmail);
  }, [lastEmail]);

  // Compte à rebours du verrouillage.
  useEffect(() => {
    if (lockSec <= 0) return undefined;
    const id = setInterval(() => setLockSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [lockSec]);

  useEffect(() => {
    if (lockSec === 0) setErrors((e) => (e.form ? { ...e, form: undefined } : e));
  }, [lockSec]);

  const submit = async () => {
    const found = {
      email: validateEmail(email),
      password: password ? null : 'Le mot de passe est obligatoire.',
    };
    if (found.email || found.password) {
      setErrors(found);
      feedbackError();
      return;
    }
    setErrors({});
    setLoading(true);
    const result = await login({ email, password });
    setLoading(false);
    if (result.ok) { feedbackSuccess(); return; }
    feedbackError();
    if (result.locked) {
      setLockSec(result.retryInSec || 0);
      setErrors({ form: result.error });
      return;
    }
    if (typeof result.failedCount === 'number') {
      setFailed({ count: result.failedCount, max: result.maxAttempts || 5 });
    }
    if (result.field === 'email' || result.field === 'password') {
      setErrors({ [result.field]: result.error });
    } else {
      setErrors({ form: result.error });
    }
  };

  const goRegister = () => {
    clearError();
    navigation.navigate('Register');
  };

  const locked = lockSec > 0;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} enabled={Platform.OS !== 'ios'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
          <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityLabel="Logo Mizane" />
          <Text style={[typography.largeTitle, { color: colors.label }]}>Connexion</Text>
          <Text style={[typography.body, styles.subtitle, { color: colors.secondaryLabel }]}>
            Content de vous revoir.
          </Text>

          <FormField
            label="Adresse e-mail"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
            }}
            error={errors.email}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <FormField
            label="Mot de passe"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (errors.password || errors.form) setErrors((e) => ({ ...e, password: undefined, form: locked ? e.form : undefined }));
            }}
            error={errors.password}
            secure
            inputRef={passwordRef}
            autoComplete="current-password"
            textContentType="password"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={submit}
          />

          {locked ? (
            <Text accessibilityLiveRegion="polite" style={[typography.footnote, styles.msg, { color: colors.overGoal }]}>
              Trop d’essais. Réessayez dans {formatWait(lockSec)}.
            </Text>
          ) : errors.form ? (
            <Text accessibilityLiveRegion="polite" style={[typography.footnote, styles.msg, { color: colors.overGoal }]}>
              {errors.form}
            </Text>
          ) : null}
          {!locked && failed.count > 0 ? (
            <Text style={[typography.footnote, styles.msg, { color: colors.secondaryLabel }]}>
              Tentative {failed.count} sur {failed.max}
            </Text>
          ) : null}

          <PrimaryButton title="Se connecter" onPress={submit} loading={loading} disabled={locked} />

          <Pressable accessibilityRole="link" onPress={goRegister} style={styles.link}>
            <Text style={[typography.body, { color: colors.primary }]}>Pas encore de compte ? Créer un compte</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingTop: spacing.xl },
  logo: { width: 72, height: 72, borderRadius: 16, marginBottom: spacing.lg },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.lg },
  msg: { marginBottom: spacing.sm },
  link: { alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: spacing.md },
});
