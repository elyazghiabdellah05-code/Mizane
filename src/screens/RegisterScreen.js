import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { spacing, typography } from '../theme/tokens';
import {
  validateName,
  validateEmail,
  validatePassword,
  validateConfirm,
  passwordStrength,
} from '../utils/validation';
import FormField from '../components/FormField';
import { feedbackError, feedbackSuccess } from '../utils/feedback';
import PrimaryButton from '../components/PrimaryButton';

function StrengthMeter({ password }) {
  const { colors } = useTheme();
  const { level, label } = passwordStrength(password);
  if (!level) return null;
  const color = level === 1 ? colors.overGoal : colors.primary;
  return (
    <View style={styles.strength} accessible accessibilityLabel={`Force du mot de passe : ${label}`}>
      <View style={styles.bars}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.bar, { backgroundColor: n <= level ? color : colors.hairline }]} />
        ))}
      </View>
      <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{label}</Text>
    </View>
  );
}

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const { register, clearError } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const update = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key] || errors.form) setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const submit = async () => {
    const found = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    };
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      feedbackError();
      return;
    }
    setLoading(true);
    const result = await register(form);
    setLoading(false);
    if (result.ok) { feedbackSuccess(); return; }
    feedbackError();
    if (!result.ok) {
      if (result.field && ['name', 'email', 'password', 'confirm'].includes(result.field)) {
        setErrors({ [result.field]: result.error });
      } else {
        setErrors({ form: result.error });
      }
    }
  };

  const goLogin = () => {
    clearError();
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} enabled={Platform.OS !== 'ios'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
          <Text style={[typography.largeTitle, { color: colors.label }]}>Créer un compte</Text>
          <Text style={[typography.body, styles.subtitle, { color: colors.secondaryLabel }]}>
            Vos données restent sur cet appareil.
          </Text>

          <FormField
            label="Nom"
            value={form.name}
            onChangeText={update('name')}
            error={errors.name}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <FormField
            label="Adresse e-mail"
            value={form.email}
            onChangeText={update('email')}
            error={errors.email}
            inputRef={emailRef}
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
            value={form.password}
            onChangeText={update('password')}
            error={errors.password}
            hint="8 caractères minimum."
            secure
            inputRef={passwordRef}
            autoComplete="new-password"
            textContentType="newPassword"
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />
          <StrengthMeter password={form.password} />
          <FormField
            label="Confirmer le mot de passe"
            value={form.confirm}
            onChangeText={update('confirm')}
            error={errors.confirm}
            secure
            inputRef={confirmRef}
            autoComplete="new-password"
            textContentType="newPassword"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={submit}
          />

          <Text style={[typography.footnote, styles.warning, { color: colors.secondaryLabel }]}>
            Le mot de passe ne peut pas être récupéré.
          </Text>

          {errors.form ? (
            <Text accessibilityLiveRegion="polite" style={[typography.footnote, styles.formError, { color: colors.overGoal }]}>
              {errors.form}
            </Text>
          ) : null}

          <PrimaryButton title="Créer mon compte" onPress={submit} loading={loading} style={styles.submit} />

          <Pressable accessibilityRole="link" onPress={goLogin} style={styles.link}>
            <Text style={[typography.body, { color: colors.primary }]}>Déjà un compte ? Se connecter</Text>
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
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.lg },
  strength: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: -spacing.xs, marginBottom: spacing.md },
  bars: { flexDirection: 'row', gap: 4, flex: 1 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
  warning: { marginBottom: spacing.md },
  formError: { marginBottom: spacing.sm },
  submit: { marginTop: spacing.xs },
  link: { alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: spacing.md },
});
