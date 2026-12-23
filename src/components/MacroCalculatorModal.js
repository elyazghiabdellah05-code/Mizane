import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, Modal, Keyboard, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { ACTIVITY_LEVELS, GOAL_MODES, MACRO_PLANS, calculateMacros } from '../utils/macroCalculator';
import { validateNumber, parseNumber } from '../utils/validation';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';
import FormField from './FormField';
import Segmented from './Segmented';
import PrimaryButton from './PrimaryButton';
import KeyboardDoneBar from './KeyboardDoneBar';

const SEX_OPTIONS = [
  { key: 'male', label: 'Homme' },
  { key: 'female', label: 'Femme' },
];

function Choice({ label, active, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={[
        styles.choice,
        { borderColor: active ? colors.primary : colors.fieldBorder, backgroundColor: active ? colors.primary : 'transparent' },
      ]}
    >
      <Text style={[typography.footnote, { color: active ? colors.onPrimary : colors.label }]}>{label}</Text>
    </Pressable>
  );
}

function MacroCell({ label, value }) {
  const { colors } = useTheme();
  return (
    <View style={styles.macroCol}>
      <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{label}</Text>
      <Text style={[typography.headline, typography.tabular, { color: colors.label }]}>{value} g</Text>
    </View>
  );
}

export default function MacroCalculatorModal({ visible, onClose, onApply }) {
  const { colors } = useTheme();
  const [sex, setSex] = useState('male');
  const [age, setAge] = useState('25');
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('70');
  const [activityKey, setActivityKey] = useState('moderate');
  const [goalKey, setGoalKey] = useState('maintain');
  const [planKey, setPlanKey] = useState('balanced');

  const errors = {
    age: validateNumber(age, { label: 'L’âge', min: 15, max: 100, integer: true }),
    height: validateNumber(heightCm, { label: 'La taille', min: 120, max: 240 }),
    weight: validateNumber(weightKg, { label: 'Le poids', min: 35, max: 250 }),
  };
  const invalid = Boolean(errors.age || errors.height || errors.weight);

  const result = useMemo(
    () =>
      calculateMacros({
        age: parseNumber(age),
        sex,
        heightCm: parseNumber(heightCm),
        weightKg: parseNumber(weightKg),
        activityKey,
        goalKey,
        planKey,
      }),
    [age, sex, heightCm, weightKg, activityKey, goalKey, planKey]
  );

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  const apply = () => {
    Keyboard.dismiss();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onApply({ kcal: result.kcal, protein: result.protein, carbs: result.carbs, fat: result.fat });
    onClose();
  };

  const sectionStyle = [typography.footnote, styles.section, { color: colors.secondaryLabel }];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
        <View style={styles.header}>
          <Text style={[typography.headline, { color: colors.label }]}>Calculateur de macros</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer le calculateur"
            onPress={close}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-down" size={24} color={colors.label} />
          </Pressable>
        </View>
        <Rule weight="thick" inset={spacing.md} />

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel, letterSpacing: 0.8 }]}>
            OBJECTIF QUOTIDIEN (MIFFLIN-ST JEOR)
          </Text>
          <Text style={[typography.numericDisplay, { color: colors.label }]}>{result.kcal}</Text>
          <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
            kcal/jour · métabolisme de base {result.bmr} · maintien {result.tdee}
          </Text>
          <View style={styles.macroSummary}>
            <MacroCell label="Protéines" value={result.protein} />
            <MacroCell label="Glucides" value={result.carbs} />
            <MacroCell label="Lipides" value={result.fat} />
          </View>
          <Rule weight="regular" style={styles.afterResult} />

          <Text style={sectionStyle}>PROFIL</Text>
          <Segmented options={SEX_OPTIONS} value={sex} onChange={setSex} style={styles.sex} />
          <View style={styles.threeCol}>
            <FormField style={styles.col} label="Âge" value={age} onChangeText={setAge} keyboardType="number-pad" error={errors.age ? 'Invalide' : null} />
            <FormField style={styles.col} label="Taille (cm)" value={heightCm} onChangeText={setHeightCm} keyboardType="decimal-pad" error={errors.height ? 'Invalide' : null} />
            <FormField style={styles.col} label="Poids (kg)" value={weightKg} onChangeText={setWeightKg} keyboardType="decimal-pad" error={errors.weight ? 'Invalide' : null} />
          </View>
          {invalid ? (
            <Text style={[typography.footnote, { color: colors.overGoal }]}>
              {errors.age || errors.height || errors.weight}
            </Text>
          ) : null}

          <Text style={sectionStyle}>NIVEAU D’ACTIVITÉ</Text>
          <View style={styles.list}>
            {ACTIVITY_LEVELS.map((a) => (
              <Choice key={a.key} label={a.label} active={activityKey === a.key} onPress={() => setActivityKey(a.key)} />
            ))}
          </View>

          <Text style={sectionStyle}>OBJECTIF</Text>
          <View style={styles.chips}>
            {GOAL_MODES.map((g) => (
              <Choice key={g.key} label={g.label} active={goalKey === g.key} onPress={() => setGoalKey(g.key)} />
            ))}
          </View>

          <Text style={sectionStyle}>RÉPARTITION DES MACROS</Text>
          <View style={styles.chips}>
            {MACRO_PLANS.map((p) => (
              <Choice key={p.key} label={p.label} active={planKey === p.key} onPress={() => setPlanKey(p.key)} />
            ))}
          </View>

          <PrimaryButton title="Appliquer à mes objectifs" onPress={apply} disabled={invalid} style={styles.apply} />
        </ScrollView>
        <KeyboardDoneBar />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  macroSummary: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  macroCol: { flex: 1 },
  afterResult: { marginTop: spacing.md },
  section: { marginTop: spacing.lg, marginBottom: spacing.xs, letterSpacing: 0.8 },
  sex: { marginBottom: spacing.md },
  threeCol: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1 },
  list: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choice: { borderWidth: 1, borderRadius: 6, minHeight: 40, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  apply: { marginTop: spacing.xl },
  pressed: { opacity: 0.6 },
});
