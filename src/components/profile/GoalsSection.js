import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Keyboard, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { kcalFromMacros } from '../../utils/nutrition';
import { validateWeight, parseNumber } from '../../utils/validation';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import Rule from '../Rule';
import MacroCalculatorModal from '../MacroCalculatorModal';
import { SectionTitle, Row } from './ProfileParts';

const GOAL_FIELDS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', step: 50, min: 1000 },
  { key: 'protein', label: 'Protéines', unit: 'g', step: 5, min: 20 },
  { key: 'carbs', label: 'Glucides', unit: 'g', step: 5, min: 20 },
  { key: 'fat', label: 'Lipides', unit: 'g', step: 5, min: 15 },
];

export default function GoalsSection() {
  const { colors } = useTheme();
  const { goal, setGoal, weightGoal, setWeightGoal, showToast } = useNutrition();
  const [calcOpen, setCalcOpen] = useState(false);
  const [weightText, setWeightText] = useState(weightGoal != null ? String(weightGoal) : '');
  const [weightError, setWeightError] = useState(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const savedTimer = useRef(null);

  useEffect(() => {
    setWeightText(weightGoal != null ? String(weightGoal) : '');
  }, [weightGoal]);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const flashSaved = () => {
    setSavedBanner(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSavedBanner(false), 2000);
  };

  const stepGoal = (field, delta) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGoal({ [field.key]: Math.max(field.min, (goal[field.key] || 0) + delta) });
  };

  const macroKcal = kcalFromMacros(goal.protein, goal.carbs, goal.fat);

  const normalizedCurrent = weightGoal != null ? String(weightGoal) : '';
  const trimmedInput = weightText.trim();
  const parsedInput = parseNumber(trimmedInput);
  const isUnchanged =
    trimmedInput === ''
      ? weightGoal == null
      : Number.isFinite(parsedInput) &&
        weightGoal != null &&
        Math.round(parsedInput * 10) / 10 === weightGoal;

  const saveWeight = () => {
    if (trimmedInput === '') {
      Keyboard.dismiss();
      setWeightError(null);
      setWeightGoal(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Objectif de poids supprimé');
      flashSaved();
      return;
    }
    const error = validateWeight(weightText);
    setWeightError(error);
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    const rounded = Math.round(parseNumber(weightText) * 10) / 10;
    Keyboard.dismiss();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setWeightGoal(rounded);
    setWeightText(String(rounded));
    showToast(`Objectif de poids enregistré (${rounded} kg)`);
    flashSaved();
  };

  const clearWeight = () => {
    Keyboard.dismiss();
    setWeightError(null);
    setWeightText('');
    setWeightGoal(null);
    Haptics.selectionAsync();
    showToast('Objectif de poids supprimé');
  };

  return (
    <View>
      <SectionTitle>Objectifs quotidiens</SectionTitle>
      <Row label="Calculateur de macros" value="Calculer" chevron onPress={() => setCalcOpen(true)} />

      {GOAL_FIELDS.map((f) => (
        <View key={f.key}>
          <View style={styles.goalRow}>
            <Text style={[typography.body, { color: colors.label }]}>{f.label}</Text>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Diminuer ${f.label}`}
                onPress={() => stepGoal(f, -f.step)}
                style={({ pressed }) => [styles.stepBtn, { borderColor: colors.fieldBorder }, pressed && styles.pressed]}
              >
                <Ionicons name="remove" size={18} color={colors.label} />
              </Pressable>
              <Text style={[typography.body, typography.tabular, styles.goalVal, { color: colors.label }]}>
                {goal[f.key]} {f.unit}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Augmenter ${f.label}`}
                onPress={() => stepGoal(f, f.step)}
                style={({ pressed }) => [styles.stepBtn, { borderColor: colors.fieldBorder }, pressed && styles.pressed]}
              >
                <Ionicons name="add" size={18} color={colors.label} />
              </Pressable>
            </View>
          </View>
          <Rule weight="hairline" />
        </View>
      ))}

      <Row
        label={`Ajuster les calories aux macros (${macroKcal} kcal)`}
        value="Appliquer"
        onPress={() => {
          Haptics.selectionAsync();
          setGoal({ kcal: macroKcal });
        }}
      />

      <View style={styles.weight}>
        <FormField
          label="Objectif de poids (kg)"
          value={weightText}
          onChangeText={(v) => {
            setWeightText(v);
            setWeightError(null);
            if (savedBanner) setSavedBanner(false);
          }}
          error={weightError}
          keyboardType="decimal-pad"
          placeholder="Ex. : 70"
          hint={
            weightGoal != null
              ? `Objectif actuel : ${normalizedCurrent} kg (affiché dans l’historique).`
              : 'Facultatif (20 à 400 kg). Affiché dans l’historique.'
          }
          onSubmitEditing={saveWeight}
        />

        <PrimaryButton
          title={savedBanner ? '✓ Objectif enregistré' : 'Enregistrer l’objectif de poids'}
          onPress={saveWeight}
          variant={savedBanner ? 'primary' : 'outline'}
          disabled={!savedBanner && isUnchanged}
        />

        {weightGoal != null ? (
          <Pressable
            accessibilityRole="button"
            onPress={clearWeight}
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
          >
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
              Supprimer l’objectif de poids
            </Text>
          </Pressable>
        ) : null}
      </View>

      <MacroCalculatorModal visible={calcOpen} onClose={() => setCalcOpen(false)} onApply={(g) => setGoal(g)} />
    </View>
  );
}

const styles = StyleSheet.create({
  goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stepBtn: { width: 44, height: 44, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  goalVal: { minWidth: 82, textAlign: 'center' },
  weight: { marginTop: spacing.md },
  clearBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs },
  pressed: { opacity: 0.6 },
});