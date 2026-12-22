import React, { useState } from 'react';
import { View, Text, Modal, Pressable, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { MEAL_TYPES } from '../../constants/meals';
import { validateQuickAdd, parseNumber } from '../../utils/validation';
import { feedbackError, feedbackSuccess } from '../../utils/feedback';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import Segmented from '../Segmented';
import KeyboardDoneBar from '../KeyboardDoneBar';
import Rule from '../Rule';

const OPTIONS = MEAL_TYPES.map((m) => ({
  key: m.key,
  label: m.label === 'Petit-déjeuner' ? 'Petit-déj.' : m.label,
}));

const parseOptional = (val) => (String(val).trim() === '' ? 0 : parseNumber(val) || 0);

// Ajout rapide : un aliment sans code-barres (nom, calories, macros et autres nutriments facultatifs).
export default function QuickAddModal({ visible, defaultMealType = 'snack', onClose, onSubmit }) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugar, setSugar] = useState('');
  const [mealType, setMealType] = useState(defaultMealType);
  const [errors, setErrors] = useState({});

  const reset = () => {
    setName('');
    setKcal('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setSugar('');
    setErrors({});
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    const errs = validateQuickAdd({ name, kcal, protein });
    setErrors(errs);
    if (Object.keys(errs).length > 0) { feedbackError(); return; }
    feedbackSuccess();
    onSubmit({
      name: name.trim(),
      kcal: Math.round(parseNumber(kcal)),
      protein: parseOptional(protein),
      carbs: parseOptional(carbs),
      fat: parseOptional(fat),
      fiber: parseOptional(fiber),
      sugar: parseOptional(sugar),
      mealType,
    });
    reset();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.card, { backgroundColor: colors.background }]}>
          <View style={styles.header}>
            <Text style={[typography.title, { color: colors.label }]}>Ajout rapide</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer l’ajout rapide" onPress={close} style={styles.iconBtn}>
              <Ionicons name="chevron-down" size={22} color={colors.label} />
            </Pressable>
          </View>
          <Rule weight="thick" style={{ marginBottom: spacing.md }} />
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            <FormField label="Nom de l’aliment" value={name} onChangeText={setName} placeholder="ex. Pomme, pâtes maison" error={errors.name} />

            <View style={styles.twoCol}>
              <FormField style={styles.col} label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="number-pad" placeholder="250" error={errors.kcal} />
              <FormField style={styles.col} label="Protéines (g, facultatif)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="0" error={errors.protein} />
            </View>

            <View style={styles.twoCol}>
              <FormField style={styles.col} label="Glucides (g, facultatif)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="0" />
              <FormField style={styles.col} label="Lipides (g, facultatif)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="0" />
            </View>

            <View style={styles.twoCol}>
              <FormField style={styles.col} label="Fibres (g, facultatif)" value={fiber} onChangeText={setFiber} keyboardType="decimal-pad" placeholder="0" />
              <FormField style={styles.col} label="Sucres (g, facultatif)" value={sugar} onChangeText={setSugar} keyboardType="decimal-pad" placeholder="0" />
            </View>

            <Segmented options={OPTIONS} value={mealType} onChange={setMealType} />
            <PrimaryButton title="Ajouter au journal" onPress={submit} style={{ marginTop: spacing.md }} />
          </ScrollView>
        </View>
        <KeyboardDoneBar />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  card: { padding: spacing.md, paddingBottom: spacing.xl, flexShrink: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
});