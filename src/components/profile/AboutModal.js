import React from 'react';
import { Modal, View, Text, ScrollView, Pressable, Linking, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import appJson from '../../../app.json';
import {
  SCHOOL,
  SUPERVISOR,
  TEAM,
  LINKS,
  OPEN_FOOD_FACTS_CREDIT,
  PRIVACY_POINTS,
} from '../../constants/about';
import PrimaryButton from '../PrimaryButton';
import Rule from '../Rule';

const VERSION = appJson?.expo?.version || '1.0.0';

function Title({ children }) {
  const { colors } = useTheme();
  return (
    <>
      <Text style={[typography.footnote, styles.section, { color: colors.secondaryLabel }]}>{children}</Text>
      <Rule weight="thick" />
    </>
  );
}

function LinkRow({ label, url }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => Linking.openURL(url).catch(() => {})}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

export default function AboutModal({ visible, onClose }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[typography.title, { color: colors.label }]}>Mizane</Text>
          <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
            Version {VERSION} · Votre balance nutritionnelle au quotidien
          </Text>

          <Title>Le projet</Title>
          <Text style={[typography.body, { color: colors.label }]}>{SCHOOL.name}</Text>
          <Text style={[typography.body, { color: colors.label }]}>
            {SCHOOL.module} · {SCHOOL.classe} · {SCHOOL.year}
          </Text>
          <Text style={[typography.body, styles.gap, { color: colors.label }]}>Encadrante : {SUPERVISOR}</Text>

          <Title>L’équipe</Title>
          {TEAM.map((m) => (
            <View key={m.name} style={styles.member}>
              <Text style={[typography.body, { color: colors.label }]}>{m.name}</Text>
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{m.role}</Text>
            </View>
          ))}

          <Title>Données produits</Title>
          <Text style={[typography.body, { color: colors.label }]}>{OPEN_FOOD_FACTS_CREDIT}</Text>
          <LinkRow label="Open Food Facts" url={LINKS.openFoodFacts} />
          <LinkRow label="Licence ODbL" url={LINKS.odbl} />

          <Title>Confidentialité et sécurité</Title>
          {PRIVACY_POINTS.map((p) => (
            <Text key={p} style={[typography.body, styles.point, { color: colors.label }]}>
              • {p}
            </Text>
          ))}
          <LinkRow label="Politique de sécurité (dépôt GitHub)" url={LINKS.securityPolicy} />

          <PrimaryButton title="Fermer" onPress={onClose} variant="outline" style={styles.close} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  section: { marginTop: spacing.lg, marginBottom: spacing.xs, letterSpacing: 0.8, textTransform: 'uppercase' },
  gap: { marginTop: spacing.xs },
  member: { paddingVertical: spacing.xs },
  point: { marginBottom: spacing.xs },
  link: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  close: { marginTop: spacing.lg },
});
