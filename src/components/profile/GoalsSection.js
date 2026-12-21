import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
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
  const [weightText, setWeightText] = useState(weightGoal ? String(weightGoal) : '');
  const [weightError, setWeightError] = useState(null);

  const stepGoal = (field, delta) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGoal({ [field.key]: Math.max(field.min, (goal[field.key] || 0) + delta) });
  };

  const macroKcal = kcalFromMacros(goal.protein, goal.carbs, goal.fat);

  const saveWeight = () => {
    if (weightText.trim() === '') {
      setWeightError(null);
      setWeightGoal(null);
      showToast('Objectif de poids supprimé');
      return;
    }
    const error = validateWeight(weightText);
    setWeightError(error);
    if (error) return;
    setWeightGoal(parseNumber(weightText));
    showToast('Objectif de poids enregistré');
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
          }}
          error={weightError}
          keyboardType="decimal-pad"
          hint="Facultatif. Affiché dans l’historique."
          onSubmitEditing={saveWeight}
        />
        <PrimaryButton title="Enregistrer l’objectif de poids" onPress={saveWeight} variant="outline" />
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
  pressed: { opacity: 0.6 },
});
