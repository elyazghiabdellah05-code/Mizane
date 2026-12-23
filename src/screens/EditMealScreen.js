import React, { useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, Platform, StyleSheet, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import { MEAL_TYPES } from '../constants/meals';
import { rescaleMeal } from '../utils/mealMath';
import { getPortionPresets } from '../utils/portions';
import { validateGrams, parseNumber } from '../utils/validation';
import { feedbackError, feedbackSuccess } from '../utils/feedback';
import { spacing, typography } from '../theme/tokens';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import Segmented from '../components/Segmented';
import ProductAvatar from '../components/ProductAvatar';
import Rule from '../components/Rule';
import KeyboardDoneBar from '../components/KeyboardDoneBar';
import { showAlert } from '../utils/alert';

function rescaleWithFiber(meal, grams) {
  const next = rescaleMeal(meal, grams);
  const origFiber = meal?.nutrients?.fiber;
  if (origFiber !== undefined && origFiber !== null && next && next.fiber === undefined) {
    const baseGrams = Math.max(1, Number(meal.grams) || 100);
    next.fiber = Math.round((((Number(origFiber) || 0) * grams) / baseGrams) * 10) / 10;
  }
  return next;
}

export default function EditMealScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { meals, updateMeal, removeMeal } = useNutrition();
  const mealId = route?.params?.mealId;

  // On garde le repas tel qu'à l'ouverture : les recalculs partent toujours de l'original.
  const original = useRef(meals.find((m) => m.id === mealId)).current;

  const [gramsInput, setGramsInput] = useState(original ? String(original.grams) : '');
  const [mealType, setMealType] = useState(original?.mealType || 'snack');
  const [error, setError] = useState(null);

  const preview = useMemo(() => {
    if (!original) return null;
    return validateGrams(gramsInput) ? null : rescaleWithFiber(original, parseNumber(gramsInput));
  }, [original, gramsInput]);

  const presets = useMemo(() => {
    if (!original || original.barcode === 'manual') return [];
    return getPortionPresets({
      barcode: original.barcode,
      name: original.name,
      servingQuantity: original.grams,
    });
  }, [original]);

  if (!original) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.missing}>
          <Text style={[typography.body, { color: colors.label }]}>Ce repas n’existe plus.</Text>
          <PrimaryButton title="Fermer" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
        </View>
      </SafeAreaView>
    );
  }

  const parsedGrams = validateGrams(gramsInput) ? 0 : parseNumber(gramsInput);

  const handleSave = () => {
    const err = validateGrams(gramsInput);
    setError(err);
    if (err) { feedbackError(); return; }
    const grams = parseNumber(gramsInput);
    feedbackSuccess();
    updateMeal({ ...original, grams, mealType, nutrients: rescaleWithFiber(original, grams) });
    navigation.goBack();
  };

  const doDelete = () => {
    removeMeal(original.id);
    navigation.goBack();
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      doDelete();
      return;
    }
    showAlert('Supprimer ce repas ?', original.name, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: doDelete },
    ]);
  };

  const showFiber = Number(original.nutrients?.fiber) > 0;
  const rows = preview
    ? [
        ['Calories', `${preview.kcal} kcal`],
        ['Protéines', `${preview.protein} g`],
        ['Glucides', `${preview.carbs} g`],
        ['Lipides', `${preview.fat} g`],
        ...(showFiber ? [['Fibres', `${preview.fiber ?? 0} g`]] : []),
        ['Sucre', `${preview.sugar} g`],
        ['Sel', `${preview.salt} g`],
      ]
    : null;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      <View style={styles.header}>
        <Text style={[typography.title, { color: colors.label, flex: 1 }]}>Modifier le repas</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.label} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <View style={styles.product}>
          <ProductAvatar uri={original.imageUrl} size={56} accessibilityLabel={original.name} />
          <View style={{ flex: 1 }}>
            <Text style={[typography.headline, { color: colors.label }]} numberOfLines={2}>{original.name}</Text>
            {original.brand ? (
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]} numberOfLines={1}>{original.brand}</Text>
            ) : null}
          </View>
        </View>

        <FormField
          label="Quantité (g)"
          value={gramsInput}
          onChangeText={(t) => { setGramsInput(t); if (error) setError(null); }}
          keyboardType="decimal-pad"
          error={error}
          style={presets.length > 0 ? { marginBottom: spacing.xs } : undefined}
        />

        {presets.length > 0 ? (
          <View style={styles.presets}>
            {presets.map((p) => {
              const active = parsedGrams === p.grams;
              return (
                <Pressable
                  key={`${p.grams}-${p.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => { setGramsInput(String(p.grams)); if (error) setError(null); }}
                  style={[styles.chip, { borderColor: colors.fieldBorder }, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                >
                  <Text style={[typography.footnote, { color: active ? colors.onPrimary : colors.label }]}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Text style={[typography.footnote, { color: colors.secondaryLabel, marginBottom: spacing.xs }]}>Repas</Text>
        <Segmented
          options={MEAL_TYPES.map((m) => ({ key: m.key, label: m.label === 'Petit-déjeuner' ? 'Petit-déj.' : m.label }))}
          value={mealType}
          onChange={setMealType}
          style={{ marginBottom: spacing.md }}
        />

        <Rule weight="thick" />
        {rows ? (
          rows.map(([label, value]) => (
            <View key={label}>
              <View style={styles.resultRow}>
                <Text style={[typography.body, { color: colors.label }]}>{label}</Text>
                <Text style={[typography.body, typography.tabular, { color: colors.label }]}>{value}</Text>
              </View>
              <Rule weight="hairline" />
            </View>
          ))
        ) : (
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.sm }]}>
            Saisissez une quantité valide pour voir le résultat.
          </Text>
        )}

        <PrimaryButton title="Enregistrer" onPress={handleSave} style={{ marginTop: spacing.lg }} />
        <PrimaryButton title="Supprimer ce repas" variant="danger" onPress={handleDelete} style={{ marginTop: spacing.sm }} />
      </ScrollView>
      <KeyboardDoneBar />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.md },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  product: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs, marginBottom: spacing.md },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: spacing.md, minHeight: 34, justifyContent: 'center' },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center' },
  missing: { flex: 1, padding: spacing.lg, justifyContent: 'center' },
});
