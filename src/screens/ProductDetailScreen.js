import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import { useProductLookup } from '../hooks/useProductLookup';
import { OFFLINE_SOURCES } from '../data/offlineCatalog';
import { MEAL_TYPES, mealTypeForNow } from '../constants/meals';
import { scaleNutriments, dailyTotals, toDateKey } from '../utils/nutrition';
import { getPortionPresets } from '../utils/portions';
import { validateGrams, parseNumber } from '../utils/validation';
import { spacing, typography } from '../theme/tokens';
import ProductAvatar from '../components/ProductAvatar';
import NutriScoreBadge from '../components/NutriScoreBadge';
import PrimaryButton from '../components/PrimaryButton';
import FormField from '../components/FormField';
import Segmented from '../components/Segmented';
import KeyboardDoneBar from '../components/KeyboardDoneBar';
import { showAlert } from '../utils/alert';

const ERROR_TEXT = {
  NOT_FOUND: ['Produit introuvable', "Ce code-barres n'existe pas dans Open Food Facts."],
  INCOMPLETE: ['Données incomplètes', "Ce produit n'a pas de valeur énergétique renseignée."],
  NETWORK: ['Pas de connexion', 'Impossible de joindre Open Food Facts.'],
  TIMEOUT: ['Délai dépassé', 'Le serveur met trop de temps à répondre.'],
};

const row = (label, a, b, unit) => ({ label, a, b, unit });

export default function ProductDetailScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { barcode, mealType: mealTypeParam } = route.params || {};
  const { goal, meals, favorites, toggleFavorite, addMeal, removeProduct } = useNutrition();
  const { product, status, reason, retry } = useProductLookup(barcode);

  const [grams, setGrams] = useState('100');
  const [mealType, setMealType] = useState(mealTypeParam || mealTypeForNow());
  const [initialised, setInitialised] = useState(false);

  useEffect(() => {
    setInitialised(false);
  }, [barcode]);

  useEffect(() => {
    if (product && !initialised) {
      setGrams(String(Math.round(product.servingQuantity || 100)));
      setInitialised(true);
    }
  }, [product, initialised]);

  const gramsError = validateGrams(grams);
  const g = gramsError ? 0 : parseNumber(grams);
  const result = useMemo(() => (product ? scaleNutriments(product.nutriments, g) : null), [product, g]);
  const presets = useMemo(() => (product ? getPortionPresets(product) : []), [product]);
  const today = useMemo(() => dailyTotals(meals, toDateKey()), [meals]);

  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('ScanMain'));
  const Header = (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={goBack} hitSlop={10} style={styles.back}>
        <Ionicons name="chevron-back" size={26} color={colors.label} />
        <Text style={[typography.body, { color: colors.label }]}>Retour</Text>
      </Pressable>
    </View>
  );

  if (status === 'loading' || status === 'idle') {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
        {Header}
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.sm }]}>Recherche du produit…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'queued' || !product || (status === 'error' && reason !== 'INCOMPLETE')) {
    const queued = status === 'queued';
    const [title, body] = queued
      ? ['Hors-ligne', 'Le code a été mis en file d’attente : le produit sera récupéré dès le retour du réseau.']
      : ERROR_TEXT[reason] || ['Erreur', `Une erreur est survenue (${reason || 'inconnue'}).`];
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
        {Header}
        <View style={styles.errorBox}>
          <Text style={[typography.title, { color: colors.label }]}>{title}</Text>
          <Text style={[typography.body, { color: colors.secondaryLabel, marginTop: spacing.sm }]}>{body}</Text>
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.xs }]}>Code : {barcode}</Text>
          <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
            <PrimaryButton title="Réessayer" onPress={retry} />
            <PrimaryButton
              title="Créer ce produit"
              variant="outline"
              onPress={() => navigation.navigate('CreateProduct', { barcode, mealType: mealTypeParam })}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const incomplete = status === 'error' && reason === 'INCOMPLETE';
  const isFav = favorites.includes(product.barcode);
  const n = product.nutriments;
  const portion = result || scaleNutriments(n, 0);
  const rows = [
    row('Énergie', n.kcal, portion.kcal, 'kcal'),
    row('Protéines', n.protein, portion.protein, 'g'),
    row('Glucides', n.carbs, portion.carbs, 'g'),
    row('dont sucres', n.sugar, portion.sugar, 'g'),
    row('Lipides', n.fat, portion.fat, 'g'),
    ...(Number(n.fiber) > 0 ? [row('Fibres', n.fiber, portion.fiber ?? 0, 'g')] : []),
    row('Sel', n.salt, portion.salt, 'g'),
  ];
  const sourceMeta = Object.values(OFFLINE_SOURCES).find((src) =>
    String(product.barcode || '').startsWith(src.prefix)
  );
  const step = (d) => {
    const next = Math.max(1, Math.min(5000, Math.round((gramsError ? 100 : g) + d)));
    setGrams(String(next));
  };
  const afterAdd = Math.round(today.kcal + (result?.kcal || 0));
  const over = afterAdd > goal.kcal;

  const handleAdd = () => {
    if (gramsError || !result) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addMeal({
      id: `meal_${Date.now()}`,
      barcode: product.barcode,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      mealType,
      grams: g,
      nutrients: result,
      loggedAt: new Date().toISOString(),
    });
    navigation.navigate('Today');
  };

  const confirmDelete = () =>
    showAlert('Supprimer ce produit ?', 'Il sera retiré de vos produits et favoris. Votre journal n’est pas modifié.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          removeProduct(product.barcode);
          goBack();
        },
      },
    ]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      {Header}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <View style={styles.titleRow}>
          <ProductAvatar uri={product.imageUrl} size={72} />
          <View style={{ flex: 1 }}>
            <Text style={[typography.title, { color: colors.label }]} numberOfLines={3}>{product.name}</Text>
            {product.brand ? <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{product.brand}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            onPress={() => {
              Haptics.selectionAsync();
              toggleFavorite(product.barcode);
            }}
            hitSlop={10}
            style={styles.star}
          >
            <Ionicons name={isFav ? 'star' : 'star-outline'} size={26} color={isFav ? colors.primary : colors.secondaryLabel} />
          </Pressable>
        </View>

        {product.custom ? (
          <View style={[styles.customBox, { borderColor: colors.primary }]}>
            <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>Produit personnel</Text>
            <View style={styles.customActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('CreateProduct', { editBarcode: product.barcode, mealType: mealTypeParam })}
                hitSlop={8}
              >
                <Text style={[typography.footnote, { color: colors.label, textDecorationLine: 'underline' }]}>Modifier</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={confirmDelete} hitSlop={8}>
                <Text style={[typography.footnote, { color: colors.overGoal, textDecorationLine: 'underline' }]}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={{ marginTop: spacing.md }}>
          <NutriScoreBadge grade={product.nutriScore} />
        </View>

        {incomplete ? (
          <View style={[styles.warn, { borderColor: colors.overGoal }]}>
            <Text style={[typography.footnote, { color: colors.overGoal }]}>
              Données incomplètes : l’énergie n’est pas renseignée. Complétez ce produit pour l’ajouter à votre journal.
            </Text>
            <PrimaryButton
              title="Compléter ce produit"
              variant="outline"
              onPress={() => navigation.navigate('CreateProduct', { barcode: product.barcode, mealType: mealTypeParam })}
              style={{ marginTop: spacing.sm }}
            />
          </View>
        ) : null}

        <Text style={[typography.headline, styles.section, { color: colors.label }]}>Valeurs nutritionnelles</Text>
        <View style={[styles.tr, { borderBottomColor: colors.rule }]}>
          <Text style={[typography.footnote, styles.cLabel, { color: colors.secondaryLabel }]} />
          <Text style={[typography.footnote, styles.cNum, { color: colors.secondaryLabel }]}>Pour 100 g</Text>
          <Text style={[typography.footnote, styles.cNum, { color: colors.secondaryLabel }]}>{`Ma portion (${g || 0} g)`}</Text>
        </View>
        {rows.map((r) => (
          <View key={r.label} style={[styles.tr, { borderBottomColor: colors.hairline }]}>
            <Text style={[typography.body, styles.cLabel, { color: colors.label }]}>{r.label}</Text>
            <Text style={[typography.body, typography.tabular, styles.cNum, { color: colors.label }]}>{r.a} {r.unit}</Text>
            <Text style={[typography.body, typography.tabular, styles.cNum, { color: colors.label, fontWeight: '600' }]}>{r.b} {r.unit}</Text>
          </View>
        ))}

        {sourceMeta ? (
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.sm }]}>
            {sourceMeta.attribution}
          </Text>
        ) : null}

        {product.ingredients ? (
          <>
            <Text style={[typography.headline, styles.section, { color: colors.label }]}>Ingrédients</Text>
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{product.ingredients}</Text>
          </>
        ) : null}

        {!incomplete ? (
          <>
            <Text style={[typography.headline, styles.section, { color: colors.label }]}>Quantité</Text>
            <View style={styles.stepper}>
              <Pressable accessibilityRole="button" accessibilityLabel="Moins 10 grammes" onPress={() => step(-10)} style={[styles.stepBtn, { borderColor: colors.fieldBorder }]}>
                <Ionicons name="remove" size={22} color={colors.label} />
              </Pressable>
              <FormField
                value={grams}
                onChangeText={setGrams}
                keyboardType="decimal-pad"
                error={gramsError}
                accessibilityLabel="Quantité en grammes"
                style={styles.gramsField}
              />
              <Text style={[typography.body, { color: colors.secondaryLabel }]}>g</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Plus 10 grammes" onPress={() => step(10)} style={[styles.stepBtn, { borderColor: colors.fieldBorder }]}>
                <Ionicons name="add" size={22} color={colors.label} />
              </Pressable>
            </View>
            <View style={styles.presets}>
              {presets.map((p) => {
                const active = g === p.grams;
                return (
                  <Pressable
                    key={`${p.grams}-${p.label}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setGrams(String(p.grams))}
                    style={[styles.chip, { borderColor: colors.fieldBorder }, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  >
                    <Text style={[typography.footnote, { color: active ? colors.onPrimary : colors.label }]}>{p.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[typography.headline, styles.section, { color: colors.label }]}>Repas</Text>
            <Segmented options={MEAL_TYPES.map((m) => ({ key: m.key, label: m.label }))} value={mealType} onChange={setMealType} />

            <View style={[styles.result, { borderColor: colors.rule }]} accessibilityLiveRegion="polite">
              <Text style={[typography.numericDisplay, { color: colors.label }]}>{result ? result.kcal : 0}<Text style={typography.headline}> kcal</Text></Text>
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
                P {result?.protein ?? 0} g · G {result?.carbs ?? 0} g · L {result?.fat ?? 0} g
              </Text>
              <Text style={[typography.footnote, { color: over ? colors.overGoal : colors.secondaryLabel, marginTop: spacing.xs }]}>
                Aujourd’hui : {Math.round(today.kcal)} → {afterAdd} / {goal.kcal} kcal
              </Text>
            </View>

            <PrimaryButton title="Ajouter à mon journal" onPress={handleAdd} disabled={Boolean(gramsError)} />
          </>
        ) : null}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorBox: { padding: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  star: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  customBox: { borderWidth: 1, borderRadius: 6, padding: spacing.sm + 2, marginTop: spacing.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  customActions: { flexDirection: 'row', gap: spacing.md },
  warn: { borderWidth: 1, borderRadius: 6, padding: spacing.md, marginTop: spacing.md },
  section: { marginTop: spacing.lg, marginBottom: spacing.sm },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  cLabel: { flex: 1.2 },
  cNum: { flex: 1, textAlign: 'right' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepBtn: { width: 44, height: 44, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  gramsField: { flex: 1, marginBottom: 0 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: spacing.md, minHeight: 36, justifyContent: 'center' },
  result: { borderTopWidth: 2, borderBottomWidth: 1, paddingVertical: spacing.md, marginVertical: spacing.lg },
});
