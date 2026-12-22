import React, { useEffect } from 'react';
import { Text, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNutrition } from '../context/NutritionContext';
import { spacing, typography } from '../theme/tokens';
import GoalsSection from '../components/profile/GoalsSection';
import PreferencesSection from '../components/profile/PreferencesSection';
import DataSection from '../components/profile/DataSection';
import AccountSection from '../components/profile/AccountSection';
import AboutSection from '../components/profile/AboutSection';
import Snackbar from '../components/today/Snackbar';
import KeyboardDoneBar from '../components/KeyboardDoneBar';

export default function ProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { toast, clearToast } = useNutrition();

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => clearToast(), 2500);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <Text style={[typography.largeTitle, { color: colors.label }]}>Profil</Text>
        {user ? (
          <Text style={[typography.footnote, styles.sub, { color: colors.secondaryLabel }]}>
            {user.name} · {user.email}
          </Text>
        ) : null}

        <GoalsSection />
        <PreferencesSection onReplayIntro={() => navigation.navigate('Intro', { replay: true })} />
        <DataSection />
        <AccountSection />
        <AboutSection />
      </ScrollView>
      <KeyboardDoneBar />
      </KeyboardAvoidingView>
      {toast ? <Snackbar message={toast.message} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl + spacing.xl },
  sub: { marginBottom: spacing.sm },
});