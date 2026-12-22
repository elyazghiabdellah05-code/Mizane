import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import { validateProductForm, parseNumber } from '../utils/validation';
import { feedbackError, feedbackSuccess } from '../utils/feedback';
import { spacing, typography } from '../theme/tokens';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import KeyboardDoneBar from '../components/KeyboardDoneBar';

const str = (v) => (v === undefined || v === null || v === 0 ? '' : String(v));
const num = (v) => (String(v ?? '').trim() === '' ? 0 : parseNumber(v));

function generateInternalBarcode() {
  // Préfixe interne GS1 « 200 » + 9 chiffres + clé de contrôle EAN-13 valide.
  const body = `200${String(Date.now()).slice(-9).padStart(9, '0')}`;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return `${body}${check}`;
}

function validateFiberField(raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return undefined;
  const n = parseNumber(s);
  if (!Number.isFinite(n) || n < 0 || n > 100) return 'Valeur invalide (0 à 100 g).';
  return undefined;
}

function initialForm(existing, barcode, initialName) {
  if (existing) {
    const n = existing.nutriments || {};
    return {
      name: existing.name === 'Produit sans nom' ? '' : existing.name,
      brand: existing.brand || '',
      barcode: existing.barcode,
      servingQuantity: String(existing.servingQuantity || 100),
      kcal: str(n.kcal), protein: str(n.protein), carbs: str(n.carbs), sugar: str(n.sugar),
      fiber: str(n.fiber), fat: str(n.fat), salt: str(n.salt),
    };
  }
  return {
    name: initialName ? String(initialName).trim() : '',
    brand: '',
    barcode: barcode || '',
    servingQuantity: '100',
    kcal: '', protein: '', carbs: '', sugar: '', fiber: '', fat: '', salt: '',
  };
}

export default function CreateProductScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { products, saveCustomProduct } = useNutrition();
  const { barcode, mealType, editBarcode, initialName } = route.params || {};
  const existing = products[editBarcode || barcode];
  const editing = Boolean(editBarcode);

  const [form, setForm] = useState(() => initialForm(existing, barcode, initialName));
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key] || errors.macros) setErrors((e) => ({ ...e, [key]: undefined, macros: undefined }));
  };

  const handleGenerateBarcode = () => {
    Haptics.selectionAsync();
    set('barcode')(generateInternalBarcode());
  };

  const save = () => {
    const found = { ...validateProductForm(form) };
    const fiberErr = validateFiberField(form.fiber);
    if (fiberErr) found.fiber = fiberErr;
    setErrors(found);
    if (Object.keys(found).length > 0) { feedbackError(); return; }
    const code = form.barcode.trim();
    const hasFiber = String(form.fiber ?? '').trim() !== '';
    feedbackSuccess();
    saveCustomProduct({
      barcode: code,
      name: form.name.trim(),
      brand: form.brand.trim(),
      imageUrl: existing?.imageUrl || null,
      servingQuantity: num(form.servingQuantity) || 100,
      nutriScore: existing?.nutriScore || null,
      ingredients: existing?.ingredients || '',
      nutriments: {
        kcal: num(form.kcal), protein: num(form.protein), carbs: num(form.carbs),
        fat: num(form.fat), sugar: num(form.sugar), salt: num(form.salt),
        ...(hasFiber ? { fiber: num(form.fiber) } : {}),
      },
    });
    navigation.replace('ProductDetail', { barcode: code, mealType });
  };

  const field = (key, label, extra = {}) => (
    <FormField label={label} value={form[key]} onChangeText={set(key)} error={errors[key]} {...extra} />
  );
  const numeric = { keyboardType: 'decimal-pad' };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={() => navigation.goBack()} hitSlop={10} style={styles.back}>
          <Ionicons name="chevron-back" size={26} color={colors.label} />
          <Text style={[typography.body, { color: colors.label }]}>Retour</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <Text style={[typography.largeTitle, { color: colors.label }]}>{editing ? 'Modifier le produit' : 'Créer un produit'}</Text>
        <Text style={[typography.footnote, { color: colors.secondaryLabel, marginVertical: spacing.sm }]}>
          Les valeurs nutritionnelles sont à saisir pour 100 g.
        </Text>

        {field('name', 'Nom du produit', { autoCapitalize: 'sentences', maxLength: 80 })}
        {field('brand', 'Marque (facultatif)')}
        {field('barcode', 'Code-barres', {
          keyboardType: 'number-pad', maxLength: 14, editable: !editing,
          onChangeText: (t) => set('barcode')(t.replace(/\D/g, '')),
          style: !editing && !form.barcode ? { marginBottom: spacing.xs } : undefined,
        })}
        {!editing && !form.barcode ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Générer un code-barres interne"
            onPress={handleGenerateBarcode}
            hitSlop={6}
            style={styles.genBtn}
          >
            <Ionicons name="barcode-outline" size={16} color={colors.primary} />
            <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>
              Pas de code-barres ? Générer un code interne
            </Text>
          </Pressable>
        ) : null}
        {field('servingQuantity', 'Portion (g)', numeric)}

        <Text style={[typography.headline, styles.section, { color: colors.label }]}>Pour 100 g</Text>
        {field('kcal', 'Calories (kcal)', numeric)}
        {field('protein', 'Protéines (g)', numeric)}
        {field('carbs', 'Glucides (g)', numeric)}
        {field('sugar', 'dont sucres (g) — facultatif', numeric)}
        {field('fiber', 'Fibres (g) — facultatif', numeric)}
        {field('fat', 'Lipides (g)', numeric)}
        {field('salt', 'Sel (g) — facultatif', numeric)}
        {errors.macros ? <Text style={[typography.footnote, { color: colors.overGoal, marginBottom: spacing.md }]}>{errors.macros}</Text> : null}

        <PrimaryButton title="Enregistrer le produit" onPress={save} style={{ marginTop: spacing.sm }} />
      </ScrollView>
      <KeyboardDoneBar />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  section: { marginTop: spacing.md, marginBottom: spacing.sm },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
    minHeight: 32,
  },
});
