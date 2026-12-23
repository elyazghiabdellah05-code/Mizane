import React from 'react';
import { View, Switch } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { scheduleReminders } from '../../services/notifications';
import { spacing } from '../../theme/tokens';
import Segmented from '../Segmented';
import { SectionTitle, Row } from './ProfileParts';
import { showAlert } from '../../utils/alert';

const MODES = [
  { key: 'system', label: 'Auto' },
  { key: 'light', label: 'Clair' },
  { key: 'dark', label: 'Sombre' },
];

export default function PreferencesSection({ onReplayIntro }) {
  const { colors, mode, setMode } = useTheme();
  const { reminders, setReminders } = useNutrition();

  const toggle = async (key, value) => {
    const next = { ...reminders, [key]: value };
    const result = await scheduleReminders(next);
    if (!result.ok) {
      showAlert(
        'Rappels indisponibles',
        result.reason === 'PERMISSION'
          ? 'Les notifications sont désactivées pour Mizane. Autorisez-les dans les réglages de votre téléphone pour recevoir des rappels.'
          : 'Impossible de programmer les rappels pour le moment.'
      );
      return;
    }
    Haptics.selectionAsync();
    setReminders({ [key]: value });
  };

  // Interrupteur éteint : piste et bouton bien visibles, même en mode sombre.
  const switchProps = (value) => ({
    trackColor: { false: colors.fieldBorder, true: colors.primary },
    thumbColor: value ? colors.onPrimary : colors.secondaryLabel,
    ios_backgroundColor: colors.fieldBorder,
  });

  return (
    <View>
      <SectionTitle>Rappels</SectionTitle>
      <Row
        label="Rappels d’hydratation"
        right={
          <Switch
            accessibilityLabel="Rappels d’hydratation"
            value={reminders.hydration}
            onValueChange={(v) => toggle('hydration', v)}
            {...switchProps(reminders.hydration)}
          />
        }
      />
      <Row
        label="Rappels de repas"
        right={
          <Switch
            accessibilityLabel="Rappels de repas"
            value={reminders.meals}
            onValueChange={(v) => toggle('meals', v)}
            {...switchProps(reminders.meals)}
          />
        }
      />

      <SectionTitle>Apparence</SectionTitle>
      <View style={{ marginTop: spacing.sm, marginBottom: spacing.xs }}>
        <Segmented options={MODES} value={mode} onChange={setMode} />
      </View>

      <SectionTitle>Aide</SectionTitle>
      <Row label="Revoir la présentation" chevron onPress={onReplayIntro} />
    </View>
  );
}
