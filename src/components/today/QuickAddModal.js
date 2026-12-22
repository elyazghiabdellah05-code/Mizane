import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, Modal, Pressable, ScrollView, Animated, Easing, Keyboard, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { MEAL_TYPES } from '../../constants/meals';
import { kcalFromMacros } from '../../utils/nutrition';
import { validateQuickAdd, parseNumber } from '../../utils/validation';
import { feedbackError, feedbackSuccess } from '../../utils/feedback';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import Segmented from '../Segmented';
import KeyboardDoneBar from '../KeyboardDoneBar';
import Rule from '../Rule';

const OPTIONS = MEAL_TYPES.map((m) => ({ key: m.key, label: m.label === 'Petit-déjeuner' ? 'Petit-déj.' : m.label }));

function validateOptionalMacro(raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return undefined;
  const n = parseNumber(s);
  if (!Number.isFinite(n) || n < 0 || n > 1000) return '0 à 1000 g';
  return undefined;
}

const optNum = (raw) => (String(raw ?? '').trim() === '' ? 0 : parseNumber(raw));

// Ajout rapide : un aliment sans code-barres (nom, calories, macros facultatives).
export default function QuickAddModal({ visible, defaultMealType = 'snack', onClose, onSubmit }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const shiftY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS !== 'ios') return undefined;
    if (!visible) {
      shiftY.setValue(0);
      return undefined;
    }
    const animateTo = (toValue, duration) => {
      Animated.timing(shiftY, {
        toValue,
        duration: duration || 250,
        easing: Easing.bezier(0.38, 0.7, 0.125, 1),
        useNativeDriver: true,
      }).start();
    };
    const showSub = Keyboard.addListener('keyboardWillShow', (e) => {
      const kbHeight = e?.endCoordinates?.height ?? 0;
      animateTo(-Math.max(0, kbHeight - insets.bottom), e?.duration);
    });
    const hideSub = Keyboard.addListener('keyboardWillHide', (e) => {
      animateTo(0, e?.duration);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible, insets.bottom, shiftY]);

  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugar, setSugar] = useState('');
  const [mealType, setMealType] = useState(defaultMealType);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (visible) setMealType(defaultMealType);
  }, [visible, defaultMealType]);

  const estimatedKcal = useMemo(() => {
    const pErr = validateOptionalMacro(protein);
    const cErr = validateOptionalMacro(carbs);
    const fErr = validateOptionalMacro(fat);
    if (pErr || cErr || fErr) return 0;
    return kcalFromMacros(optNum(protein), optNum(carbs), optNum(fat));
  }, [protein, carbs, fat]);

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

  const applyEstimate = () => {
    if (estimatedKcal <= 0) return;
    setKcal(String(estimatedKcal));
    if (errors.kcal) setErrors((e) => ({ ...e, kcal: undefined }));
  };

  const submit = () => {
    const errs = { ...validateQuickAdd({ name, kcal, protein }) };
    const carbsErr = validateOptionalMacro(carbs);
    const fatErr = validateOptionalMacro(fat);
    const fiberErr = validateOptionalMacro(fiber);
    const sugarErr = validateOptionalMacro(sugar);
    if (carbsErr) errs.carbs = carbsErr;
    if (fatErr) errs.fat = fatErr;
    if (fiberErr) errs.fiber = fiberErr;
    if (sugarErr) errs.sugar = sugarErr;

    setErrors(errs);
    if (Object.keys(errs).length > 0) { feedbackError(); return; }
    feedbackSuccess();
    onSubmit({
      name: name.trim(),
      kcal: Math.round(parseNumber(kcal)),
      protein: optNum(protein),
      carbs: optNum(carbs),
      fat: optNum(fat),
      fiber: optNum(fiber),
      sugar: optNum(sugar),
      mealType,
    });
    reset();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { backgroundColor: colors.background, paddingBottom: spacing.md + insets.bottom, transform: [{ translateY: shiftY }] }]}>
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
              <FormField style={styles.col} label="Protéines (g)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="facultatif" error={errors.protein} />
            </View>
            <View style={styles.twoCol}>
              <FormField style={styles.col} label="Glucides (g)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="facultatif" error={errors.carbs} />
              <FormField style={styles.col} label="Lipides (g)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="facultatif" error={errors.fat} />
            </View>
            <View style={styles.twoCol}>
              <FormField style={styles.col} label="Fibres (g)" value={fiber} onChangeText={setFiber} keyboardType="decimal-pad" placeholder="facultatif" error={errors.fiber} />
              <FormField style={styles.col} label="Sucres (g)" value={sugar} onChangeText={setSugar} keyboardType="decimal-pad" placeholder="facultatif" error={errors.sugar} />
            </View>
            {String(kcal).trim() === '' && estimatedKcal > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Utiliser ${estimatedKcal} kilocalories estimées`}
                onPress={applyEstimate}
                style={[styles.estimateChip, { borderColor: colors.primary }]}
              >
                <Ionicons name="calculator-outline" size={14} color={colors.primary} />
                <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>
                  Estimer depuis P/G/L : {estimatedKcal} kcal
                </Text>
              </Pressable>
            ) : null}
            <Segmented options={OPTIONS} value={mealType} onChange={setMealType} />
            <PrimaryButton title="Ajouter au journal" onPress={submit} style={{ marginTop: spacing.md }} />
          </ScrollView>
        </Animated.View>
        <KeyboardDoneBar />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  card: { padding: spacing.md, flexShrink: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  estimateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.sm + 4,
    minHeight: 34,
    marginBottom: spacing.md,
  },
});
