import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import { MEAL_TYPES, mealTypeForNow } from '../constants/meals';
import { dailyTotals, toDateKey, addDaysToKey, dateFromKey, formatDateFr, scaleComboItems, comboTotals } from '../utils/nutrition';
import { spacing, typography } from '../theme/tokens';
import OfflineBanner from '../components/OfflineBanner';
import CalorieFigure from '../components/CalorieFigure';
import MacroRows from '../components/MacroRows';
import LimitsRow from '../components/LimitsRow';
import WaterTracker from '../components/WaterTracker';
import MealRow from '../components/MealRow';
import MacroCalculatorModal from '../components/MacroCalculatorModal';
import Rule from '../components/Rule';
import PrimaryButton from '../components/PrimaryButton';
import QuickAddModal from '../components/today/QuickAddModal';
import CombosModal from '../components/today/CombosModal';
import Snackbar from '../components/today/Snackbar';
import CopyDayModal from '../components/today/CopyDayModal';
import BodyImpact3D from '../components/today/BodyImpact3D';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DailyBalanceCard from '../components/today/DailyBalanceCard';
import { computeDailyBalance } from '../utils/dailyBalance';
const WORKOUTS_KEY = '@mizane_workouts';
import { copySourceDays, copyMealsToDay } from '../utils/copyMeals';

// Date du jour affiché + heure actuelle : sert à horodater les ajouts sur le bon jour.
function timestampFor(dateKey) {
  const d = dateFromKey(dateKey);
  const now = new Date();
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), 0);
  return d.toISOString();
}

export default function TodayScreen({ navigation, route }) {
  const { colors } = useTheme();
  const {
    goal, meals, combos, waterByDate, onboarded, toast,
    setGoal, addMeal, removeMeal, setWater, saveCombo, updateCombo, removeCombo,
    showToast, clearToast, completeOnboarding,
  } = useNutrition();

  const todayKey = toDateKey(new Date());
  const [dateKey, setDateKey] = useState(route?.params?.dateKey || todayKey);
  const [undoMeal, setUndoMeal] = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [combosOpen, setCombosOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const undoTimer = useRef(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const swipingIdsRef = useRef(new Set());
  const handleSwipeChange = useCallback((id, active) => {
    if (active) swipingIdsRef.current.add(id);
    else swipingIdsRef.current.delete(id);
    setScrollEnabled(swipingIdsRef.current.size === 0);
  }, []);

  // Arrivée depuis l'Historique : on affiche le jour demandé (jamais un jour futur).
  const paramKey = route?.params?.dateKey;
  useEffect(() => {
    if (paramKey) setDateKey(paramKey > todayKey ? todayKey : paramKey);
  }, [paramKey, todayKey]);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => clearToast(), 2500);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  const isToday = dateKey >= todayKey;
  const prevDateKey = addDaysToKey(dateKey, -1);

  const dayMeals = useMemo(() => meals.filter((m) => toDateKey(m.loggedAt) === dateKey), [meals, dateKey]);
  const prevDayMeals = useMemo(() => meals.filter((m) => toDateKey(m.loggedAt) === prevDateKey), [meals, prevDateKey]);
  const totals = useMemo(() => dailyTotals(dayMeals), [dayMeals]);
  const copyDays = useMemo(() => copySourceDays(meals, dateKey), [meals, dateKey]);
  const [dayWorkouts, setDayWorkouts] = useState([]);

  const loadDayWorkouts = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(WORKOUTS_KEY);
      const all = raw ? JSON.parse(raw) : [];
      setDayWorkouts(all.filter((w) => w.date === dateKey));
    } catch (e) {
      console.error('Erreur chargement exercices:', e);
    }
  }, [dateKey]);

  useFocusEffect(
    useCallback(() => {
      loadDayWorkouts();
    }, [loadDayWorkouts])
  );

  const removeWorkout = async (id) => {
    try {
      const raw = await AsyncStorage.getItem(WORKOUTS_KEY);
      const all = raw ? JSON.parse(raw) : [];
      const updated = all.filter((w) => w.id !== id);
      await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(updated));
      loadDayWorkouts();
    } catch (e) {
      console.error('Erreur suppression exercice:', e);
    }
  };

  const totalBurned = useMemo(
    () => dayWorkouts.reduce((sum, w) => sum + (Number(w.caloriesBurned) || 0), 0),
    [dayWorkouts]
  );

  const balance = useMemo(
    () =>
      computeDailyBalance({
        meals: dayMeals.map((m) => ({
          calories: m.nutrients?.kcal || 0,
          protein: m.nutrients?.protein || 0,
          carbs: m.nutrients?.carbs || 0,
          fat: m.nutrients?.fat || 0,
        })),
        workouts: dayWorkouts,
        calorieGoal: goal.kcal,
      }),
    [dayMeals, dayWorkouts, goal.kcal]
  );

  const shiftDay = (delta) => {
    const next = addDaysToKey(dateKey, delta);
    if (next > todayKey) return;
    Haptics.selectionAsync();
    setDateKey(next);
  };

  const goToday = () => {
    Haptics.selectionAsync();
    setDateKey(todayKey);
    navigation.setParams?.({ dateKey: undefined });
  };

  const openScanner = (mealType) => {
    navigation.navigate('Scan', { screen: 'ScanMain', params: mealType ? { mealType } : undefined });
  };

  const handleEditMeal = (meal) => navigation.navigate('EditMeal', { mealId: meal.id });

  const handleCopyYesterday = (mealType) => {
    const source = prevDayMeals.filter((m) => m.mealType === mealType);
    if (source.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const tsBase = Date.now();
    source.forEach((m, idx) => {
      addMeal({ ...m, id: `copy_${tsBase}_${idx}`, loggedAt: timestampFor(dateKey) }, { silent: true });
    });
    showToast(`${source.length} aliment${source.length === 1 ? '' : 's'} copié${source.length === 1 ? '' : 's'} depuis la veille`);
  };

  const handleCopyAllYesterday = () => {
    if (prevDayMeals.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const tsBase = Date.now();
    prevDayMeals.forEach((m, idx) => {
      addMeal({ ...m, id: `copy_${tsBase}_${idx}`, loggedAt: timestampFor(dateKey) }, { silent: true });
    });
    showToast(`${prevDayMeals.length} aliment${prevDayMeals.length === 1 ? '' : 's'} copié${prevDayMeals.length === 1 ? '' : 's'} depuis la veille`);
  };

  const handleCopyDay = (sourceKey) => {
    const source = meals.filter((m) => toDateKey(m.loggedAt) === sourceKey);
    if (source.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    copyMealsToDay(source, dateKey).forEach((m) => addMeal(m, { silent: true }));
    setCopyOpen(false);
    showToast(`\ aliment\ copi\u00e9\ sur ce jour`);
  };

  const handleSaveCombo = (slotTitle, slotMeals) => {
    if (!slotMeals || slotMeals.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const preview = slotMeals
      .slice(0, 2)
      .map((m) => String(m.name || '').trim())
      .filter(Boolean)
      .join(', ');
    const suffix = slotMeals.length > 2 ? ` +${slotMeals.length - 2}` : '';
    const name = preview
      ? `${slotTitle} · ${preview}${suffix}`
      : `${slotTitle} (${slotMeals.length} aliment${slotMeals.length === 1 ? '' : 's'})`;
    saveCombo({
      id: `combo_${Date.now()}`,
      name,
      mealType: slotMeals[0].mealType,
      totalKcal: Math.round(slotMeals.reduce((sum, m) => sum + (Number(m.nutrients?.kcal) || 0), 0)),
      items: slotMeals.map(({ id, loggedAt, ...rest }) => rest),
    });
  };

  const handleRenameCombo = (id, name) => {
    Haptics.selectionAsync();
    updateCombo({ id, name });
  };

  const handleLogCombo = (combo, factor = 1) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const scaledItems = scaleComboItems(combo.items, factor);
    const scaledTotals = comboTotals(combo.items, factor);
    const tsBase = Date.now();
    scaledItems.forEach((item, idx) => {
      addMeal({ ...item, id: `combo_log_${tsBase}_${idx}`, loggedAt: timestampFor(dateKey) }, { silent: true });
    });
    setCombosOpen(false);
    const labelSuffix = factor !== 1 ? ` (${String(factor).replace('.', ',')}×)` : '';
    showToast(`Combo « ${combo.name} »${labelSuffix} ajouté · ${scaledTotals.kcal} kcal`);
  };

  const handleDeleteMeal = (meal) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    removeMeal(meal.id);
    setUndoMeal(meal);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoMeal(null), 4000);
  };

  const handleUndo = useCallback(() => {
    if (!undoMeal) return;
    clearTimeout(undoTimer.current);
    addMeal(undoMeal, { silent: true });
    setUndoMeal(null);
  }, [undoMeal, addMeal]);

  const handleQuickSubmit = ({ name, kcal, protein = 0, carbs = 0, fat = 0, fiber = 0, sugar = 0, mealType }) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addMeal({
      id: `quick_${Date.now()}`,
      barcode: 'manual',
      name,
      brand: 'Ajout rapide',
      grams: 100,
      nutrients: { kcal, protein, carbs, fat, fiber, sugar, salt: 0 },
      loggedAt: timestampFor(dateKey),
      mealType,
    });
    setQuickOpen(false);
  };

  const title = isToday ? "Aujourd'hui" : formatDateFr(dateKey);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <OfflineBanner />
      <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={styles.content}>
        <View style={styles.dateBar}>
          <View style={styles.dateLeft}>
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{formatDateFr(dateKey)}</Text>
            {!isToday && (
              <Pressable accessibilityRole="button" onPress={goToday} style={[styles.todayPill, { borderColor: colors.primary }]}>
                <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>Aujourd’hui</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.arrows}>
            <Pressable accessibilityRole="button" accessibilityLabel="Jour précédent" onPress={() => shiftDay(-1)} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={20} color={colors.label} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Jour suivant"
              accessibilityState={{ disabled: isToday }}
              disabled={isToday}
              onPress={() => shiftDay(1)}
              style={[styles.iconBtn, isToday && { opacity: 0.3 }]}
            >
              <Ionicons name="chevron-forward" size={20} color={colors.label} />
            </Pressable>
          </View>
        </View>

        <View style={styles.titleRow}>
          <Text style={[typography.largeTitle, { color: colors.label, flexShrink: 1 }]} numberOfLines={1}>{title}</Text>
          <View style={styles.headerBtns}>
            {copyDays.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copier un jour"
                onPress={() => setCopyOpen(true)}
                style={[styles.quickBtn, { borderColor: colors.primary }]}
              >
                <Ionicons name="copy-outline" size={14} color={colors.primary} />
              </Pressable>
            )}
            {combos.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => setCombosOpen(true)} style={[styles.quickBtn, { borderColor: colors.primary }]}>
                <Ionicons name="bookmark-outline" size={14} color={colors.primary} />
                <Text style={[typography.footnote, { color: colors.primary }]}>Combos</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={() => setQuickOpen(true)} style={[styles.quickBtn, { borderColor: colors.primary }]}>
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={[typography.footnote, { color: colors.primary }]}>Ajout rapide</Text>
            </Pressable>
          </View>
        </View>

        <CalorieFigure eaten={totals.kcal} goal={goal.kcal} />
        <MacroRows totals={totals} goal={goal} />
        <LimitsRow meals={dayMeals} />
        <WaterTracker cups={waterByDate[dateKey] || 0} onChange={(cups) => setWater(dateKey, cups)} />
        <BodyImpact3D key={dateKey} totals={totals} goal={goal} waterCups={waterByDate[dateKey] || 0} />
        <DailyBalanceCard balance={balance} workoutCount={dayWorkouts.length} />

        <Text style={[typography.footnote, styles.sectionLabel, { color: colors.secondaryLabel }]}>REPAS</Text>
        <Rule weight="regular" />

        {MEAL_TYPES.map((sec) => {
          const slotMeals = dayMeals.filter((m) => m.mealType === sec.key);
          return (
            <View key={sec.key}>
              <MealRow
                title={sec.label}
                meals={slotMeals}
                canCopyYesterday={prevDayMeals.some((m) => m.mealType === sec.key)}
                onCopyYesterday={() => handleCopyYesterday(sec.key)}
                onSaveCombo={(items) => handleSaveCombo(sec.label, items)}
                onAdd={() => openScanner(sec.key)}
                onEditMeal={handleEditMeal}
                onDeleteMeal={handleDeleteMeal}
                onSwipeChange={handleSwipeChange}
              />
              <Rule weight="hairline" />
            </View>
          );
        })}
        <Text style={[typography.footnote, styles.sectionLabel, { color: colors.secondaryLabel, marginTop: spacing.lg }]}>
          EXERCICE
        </Text>
        <Rule weight="regular" />

        <View style={styles.exerciseRow}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.body, { color: colors.label, fontWeight: '700' }]}>
              Séance du jour
            </Text>
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
              {dayWorkouts.length === 0
                ? 'Rien d’ajouté'
                : `${dayWorkouts.length} exercice${dayWorkouts.length > 1 ? 's' : ''} • −${totalBurned} kcal`}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Exercises')}
            style={[styles.quickBtn, { borderColor: colors.primary }]}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={[typography.footnote, { color: colors.primary }]}>Ajouter</Text>
          </Pressable>
        </View>
        <Rule weight="hairline" />

        {dayWorkouts.map((w) => (
          <View key={w.id}>
            <View style={styles.workoutItem}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.label, fontWeight: '600' }]}>
                  {w.name}
                </Text>
                <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
                  {w.durationMin} min • {w.caloriesBurned} kcal brûlées
                </Text>
              </View>
              <Pressable onPress={() => removeWorkout(w.id)}>
                <Text style={[typography.footnote, { color: '#F28B82', fontWeight: '600' }]}>
                  Supprimer
                </Text>
              </Pressable>
            </View>
            <Rule weight="hairline" />
          </View>
        ))}

        {dayMeals.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Aucun repas enregistré ce jour-là.</Text>
            {prevDayMeals.length > 0 && (
              <PrimaryButton
                title={`Copier toute la veille (${prevDayMeals.length} aliment${prevDayMeals.length === 1 ? '' : 's'})`}
                variant="outline"
                onPress={handleCopyAllYesterday}
                style={{ width: '100%' }}
              />
            )}
            {isToday && <PrimaryButton title="Scanner un premier aliment" onPress={() => openScanner(mealTypeForNow())} style={{ width: '100%' }} />}
          </View>
        )}
      </ScrollView>

      {undoMeal ? (
        <Snackbar message={`${undoMeal.name} supprimé`} actionLabel="Annuler" onAction={handleUndo} />
      ) : toast ? (
        <Snackbar message={toast.message} />
      ) : null}

      <CombosModal
        visible={combosOpen}
        combos={combos}
        onClose={() => setCombosOpen(false)}
        onLog={handleLogCombo}
        onRename={handleRenameCombo}
        onRemove={removeCombo}
      />
      <CopyDayModal visible={copyOpen} days={copyDays} targetKey={dateKey} onClose={() => setCopyOpen(false)} onPick={handleCopyDay} />
      <QuickAddModal visible={quickOpen} defaultMealType={mealTypeForNow()} onClose={() => setQuickOpen(false)} onSubmit={handleQuickSubmit} />

      <MacroCalculatorModal
        visible={!onboarded}
        onClose={completeOnboarding}
        onApply={(nextGoal) => {
          setGoal(nextGoal);
          completeOnboarding();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl + spacing.xl },
  dateBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  todayPill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  arrows: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md, gap: spacing.sm },
  headerBtns: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 6, minHeight: 36, paddingHorizontal: spacing.sm },
  sectionLabel: { letterSpacing: 0.8, marginBottom: spacing.xs },
  emptyBox: { marginTop: spacing.lg, alignItems: 'center', gap: spacing.sm },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  workoutItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
});
