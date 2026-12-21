import React from 'react';
import { Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { spacing, typography } from '../theme/tokens';
import GoalsSection from '../components/profile/GoalsSection';
import PreferencesSection from '../components/profile/PreferencesSection';
import DataSection from '../components/profile/DataSection';
import AccountSection from '../components/profile/AccountSection';

export default function ProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const { user } = useAuth();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  sub: { marginBottom: spacing.sm },
});
