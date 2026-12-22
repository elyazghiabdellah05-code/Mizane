import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Polyline, Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import {
  weeklyTotals,
  toDateKey,
  dateFromKey,
  formatMonthDayFr,
  computeStreak,
} from '../utils/nutrition';
import { computeStats } from '../utils/mealMath';
import { validateWeight, parseNumber } from '../utils/validation';
import { spacing, typography } from '../theme/tokens';
import OfflineBanner from '../components/OfflineBanner';
import KeyboardDoneBar from '../components/KeyboardDoneBar';
import Rule from '../components/Rule';
import Segmented from '../components/Segmented';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import Snackbar from '../components/today/Snackbar';
import MacroChart from '../components/MacroChart';
import { feedbackError, feedbackSuccess } from '../utils/feedback';

const BAR_AREA = 140;
const CHART_HEIGHT = 148;
const WEEKDAY_INITIALS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const RANGES = [
  { key: '7', label: '7 jours' },
  { key: '28', label: '28 jours' },
];

export default function HistoryScreen({ navigation }) {
  const { colors } = useTheme();
  const { meals, goal, weightLog, weightGoal, toast, logWeight, setWeightGoal, showToast, clearToast } = useNutrition();

  const [range, setRange] = useState('7');
  const [weekOffset, setWeekOffset] = useState(0); // 0 = semaine se terminant aujourd'hui
  const [selectedIndex, setSelectedIndex] = useState(6);
  const [weightInput, setWeightInput] = useState('');
  const [weightError, setWeightError] = useState(null);
  const [goalInput, setGoalInput] = useState('');
  const [goalError, setGoalError] = useState(null);
  const [editingGoal, setEditingGoal] = useState(false);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => clearToast(), 2500);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  const endDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - weekOffset * 7);
    return d;
  }, [weekOffset]);

  const week = useMemo(() => weeklyTotals(meals, 7, endDate), [meals, endDate]);
  const month = useMemo(() => weeklyTotals(meals, 28, new Date()), [meals]);
  const activeDays = range === '7' ? week : month;
  const stats = useMemo(() => computeStats(activeDays, goal.kcal), [activeDays, goal.kcal]);
  const streak = useMemo(() => computeStreak(meals, toDateKey(new Date())), [meals]);

  const avgFiber = useMemo(() => {
    const activeSet = new Set(activeDays.filter((d) => d.kcal > 0).map((d) => d.dateKey));
    if (activeSet.size === 0) return 0;
    const totalFiber = meals.reduce((sum, m) => (
      activeSet.has(toDateKey(m.loggedAt)) ? sum + (Number(m.nutrients?.fiber) || 0) : sum
    ), 0);
    return Math.round((totalFiber / activeSet.size) * 10) / 10;
  }, [meals, activeDays]);

  const maxKcal = Math.max(goal.kcal, ...week.map((d) => d.kcal), 1);
  const goalY = BAR_AREA - Math.round((goal.kcal / maxKcal) * BAR_AREA);

  const monthRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < month.length; i += 7) rows.push(month.slice(i, i + 7));
    return rows;
  }, [month]);

  const heatHeaders = useMemo(() => {
    const first = dateFromKey(month[0].dateKey).getDay();
    return Array.from({ length: 7 }, (_, i) => WEEKDAY_INITIALS[(first + i) % 7]);
  }, [month]);

  const topFoods = useMemo(() => {
    const from = activeDays[0].dateKey;
    const to = activeDays[activeDays.length - 1].dateKey;
    const map = {};
    meals.forEach((m) => {
      const k = toDateKey(m.loggedAt);
      if (k < from || k > to) return;
      if (!map[m.name]) map[m.name] = { name: m.name, count: 0, kcal: 0 };
      map[m.name].count += 1;
      map[m.name].kcal += m.nutrients?.kcal || 0;
    });
    return Object.values(map)
      .sort((a, b) => b.count - a.count || b.kcal - a.kcal)
      .slice(0, 5);
  }, [meals, activeDays]);

  const recentWeights = weightLog.slice(-10);
  const lastWeight = weightLog.length > 0 ? weightLog[weightLog.length - 1].kg : null;

  const weightChart = useMemo(() => {
    if (recentWeights.length < 2) return null;
    const values = recentWeights.map((w) => w.kg);
    if (weightGoal) values.push(weightGoal);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = Math.max(0.5, max - min);
    const yOf = (kg) => Math.round(52 - ((kg - min) / span) * 40) + 6;
    const pts = recentWeights.map((w, i) => ({
      x: Math.round((i / (recentWeights.length - 1)) * 280) + 10,
      y: yOf(w.kg),
    }));
    return { pts, goalY: weightGoal ? yOf(weightGoal) : null };
  }, [recentWeights, weightGoal]);

  const selectedDay = week[Math.min(selectedIndex, week.length - 1)];

  const openDay = (dateKey) => {
    Haptics.selectionAsync();
    navigation.navigate('Today', { dateKey });
  };

  const handleLogWeight = () => {
    const err = validateWeight(weightInput);
    setWeightError(err);
    if (err) { feedbackError(); return; }
    const rounded = Math.round(parseNumber(weightInput) * 10) / 10;
    feedbackSuccess();
    logWeight(toDateKey(new Date()), rounded);
    setWeightInput('');
    showToast(`Poids enregistré (${rounded} kg)`);
  };

  const handleSaveGoal = () => {
    const err = validateWeight(goalInput);
    setGoalError(err);
    if (err) { feedbackError(); return; }
    const rounded = Math.round(parseNumber(goalInput) * 10) / 10;
    feedbackSuccess();
    setWeightGoal(rounded);
    setGoalInput('');
    setEditingGoal(false);
    showToast(`Objectif de poids enregistré (${rounded} kg)`);
  };

  const rangeLabel =
    range === '7'
      ? `${formatMonthDayFr(week[0].dateKey)} – ${formatMonthDayFr(week[6].dateKey)}`
      : '28 derniers jours';
  const periodDays = range === '7' ? 7 : 28;
  const weightDelta =
    lastWeight != null && weightGoal != null ? Math.round((lastWeight - weightGoal) * 10) / 10 : null;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <Text style={[typography.largeTitle, styles.title, { color: colors.label }]}>Historique</Text>
        <Segmented options={RANGES} value={range} onChange={(k) => { Haptics.selectionAsync(); setRange(k); }} />

        <View style={styles.navRow}>
          {range === '7' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Semaine précédente"
              onPress={() => { setWeekOffset((n) => n + 1); setSelectedIndex(6); }}
              style={styles.iconBtn}
            >
              <Ionicons name="chevron-back" size={20} color={colors.label} />
            </Pressable>
          ) : <View style={styles.iconBtn} />}
          <Text style={[typography.headline, { color: colors.label }]}>{rangeLabel}</Text>
          {range === '7' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Semaine suivante"
              disabled={weekOffset === 0}
              onPress={() => { setWeekOffset((n) => Math.max(0, n - 1)); setSelectedIndex(6); }}
              style={[styles.iconBtn, weekOffset === 0 && { opacity: 0.3 }]}
            >
              <Ionicons name="chevron-forward" size={20} color={colors.label} />
            </Pressable>
          ) : <View style={styles.iconBtn} />}
        </View>

        <Rule weight="thick" />
        <Text style={[typography.footnote, typography.tabular, styles.summary, { color: colors.secondaryLabel }]}>
          {stats.loggedDays}/{periodDays} jours renseignés · {stats.onTrackDays} dans l’objectif
          {streak > 0 ? ` · ${streak} j de suite` : ''}
        </Text>

        {range === '7' ? (
          <>
            <View style={styles.chartWrap}>
              <Svg width="100%" height={CHART_HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
                <Line x1="0" x2="100%" y1={goalY} y2={goalY} stroke={colors.secondaryLabel} strokeWidth="1" strokeDasharray="4 4" />
              </Svg>
              <View style={styles.chart}>
                {week.map((day, idx) => {
                  const isOver = day.kcal > goal.kcal;
                  const selected = idx === selectedIndex;
                  const h = Math.max(4, Math.round((day.kcal / maxKcal) * BAR_AREA));
                  return (
                    <Pressable
                      key={day.dateKey}
                      accessibilityRole="button"
                      accessibilityLabel={`${day.label}, ${day.kcal} kilocalories${isOver ? ', objectif dépassé' : ''}`}
                      onPress={() => { Haptics.selectionAsync(); setSelectedIndex(idx); }}
                      style={styles.barCol}
                    >
                      <View style={styles.barSlot}>
                        <View
                          style={{
                            width: '70%',
                            height: h,
                            backgroundColor: isOver ? colors.overGoal : colors.primary,
                            opacity: selected ? 1 : 0.6,
                          }}
                        />
                      </View>
                      <Text style={[typography.footnote, { color: colors.label, marginTop: spacing.xs, fontWeight: selected ? '700' : '400' }]}>
                        {day.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.xs }]}>
              Ligne pointillée : objectif de {goal.kcal} kcal
            </Text>
            <View style={styles.selectedRow}>
              <Text style={[typography.body, typography.tabular, { color: colors.label, flex: 1 }]}>
                {formatMonthDayFr(selectedDay.dateKey)} : {selectedDay.kcal} kcal
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => openDay(selectedDay.dateKey)}
                style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
              >
                <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>Voir ce jour</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text style={[typography.footnote, styles.sectionTitle, { color: colors.secondaryLabel }]}>
              RÉGULARITÉ · touchez un jour pour l’ouvrir
            </Text>
            <View style={styles.heatGrid}>
              <View style={styles.heatRow}>
                {heatHeaders.map((h, i) => (
                  <Text key={i} style={[typography.footnote, styles.heatHeader, { color: colors.secondaryLabel }]}>{h}</Text>
                ))}
              </View>
              {monthRows.map((row, rIdx) => (
                <View key={rIdx} style={styles.heatRow}>
                  {row.map((d) => {
                    const isOver = d.kcal > goal.kcal;
                    const ratio = Math.min(1, d.kcal / Math.max(1, goal.kcal));
                    return (
                      <Pressable
                        key={d.dateKey}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatMonthDayFr(d.dateKey)}, ${d.kcal} kilocalories`}
                        onPress={() => openDay(d.dateKey)}
                        style={[
                          styles.heatCell,
                          {
                            backgroundColor: d.kcal === 0 ? colors.hairline : isOver ? colors.overGoal : colors.primary,
                            opacity: d.kcal === 0 ? 0.5 : Math.max(0.3, ratio),
                          },
                        ]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </>
        )}

        <Rule weight="regular" />
        <View style={styles.avgRow}>
          <Text style={[typography.headline, { color: colors.label }]}>Moyenne par jour renseigné</Text>
          <Text style={[typography.headline, typography.tabular, { color: colors.label }]}>{stats.kcal} kcal</Text>
        </View>
        <Text style={[typography.footnote, typography.tabular, styles.avgMacros, { color: colors.secondaryLabel }]}>
          Protéines {stats.protein} g ({stats.pPct} %) · Glucides {stats.carbs} g ({stats.cPct} %) · Lipides {stats.fat} g ({stats.fPct} %)
          {avgFiber > 0 ? ` · Fibres ${avgFiber} g` : ''}
        </Text>
        <Svg width="100%" height="10" viewBox="0 0 100 10" preserveAspectRatio="none" style={{ marginBottom: spacing.md }}>
          <Rect x="0" y="0" width="100" height="10" fill={colors.hairline} />
          <Rect x="0" y="0" width={stats.pPct} height="10" fill={colors.primary} />
          <Rect x={stats.pPct} y="0" width={stats.cPct} height="10" fill={colors.secondaryLabel} />
          <Rect x={stats.pPct + stats.cPct} y="0" width={stats.fPct} height="10" fill={colors.label} />
        </Svg>

        <MacroChart days={activeDays} goal={goal} />

        <Rule weight="regular" />
        <View style={styles.avgRow}>
          <Text style={[typography.footnote, { color: colors.secondaryLabel, letterSpacing: 0.8 }]}>POIDS</Text>
          <Text style={[typography.footnote, typography.tabular, { color: colors.label }]}>
            {lastWeight != null ? `${lastWeight} kg` : 'Aucune mesure'}
          </Text>
        </View>

        {weightChart ? (
          <Svg width="100%" height="68" viewBox="0 0 300 68" style={{ marginVertical: spacing.xs }}>
            {weightChart.goalY != null && (
              <Line x1="10" x2="290" y1={weightChart.goalY} y2={weightChart.goalY} stroke={colors.accent} strokeWidth="1" strokeDasharray="4 4" />
            )}
            <Polyline points={weightChart.pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={colors.primary} strokeWidth="2" />
            {weightChart.pts.map((p, i) => (
              <Circle key={i} cx={p.x} cy={p.y} r="3" fill={colors.primary} />
            ))}
          </Svg>
        ) : null}

        <View style={styles.goalRow}>
          {weightGoal != null && !editingGoal ? (
            <Text style={[typography.footnote, { color: colors.secondaryLabel, flex: 1 }]}>
              Objectif : {weightGoal} kg
              {weightDelta != null ? ` · ${weightDelta === 0 ? 'atteint' : weightDelta > 0 ? `${weightDelta} kg à perdre` : `${Math.abs(weightDelta)} kg à prendre`}` : ''}
            </Text>
          ) : (
            <Text style={[typography.footnote, { color: colors.secondaryLabel, flex: 1 }]}>
              {weightGoal == null ? 'Aucun objectif de poids défini' : 'Nouvel objectif de poids'}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => { setEditingGoal((v) => !v); setGoalError(null); setGoalInput(weightGoal != null ? String(weightGoal) : ''); }}
            style={styles.linkBtn}
          >
            <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>
              {editingGoal ? 'Annuler' : weightGoal == null ? 'Définir' : 'Modifier'}
            </Text>
          </Pressable>
        </View>
        {editingGoal && (
          <View>
            <FormField
              label="Objectif de poids (kg)"
              value={goalInput}
              onChangeText={setGoalInput}
              keyboardType="decimal-pad"
              placeholder="ex. 70"
              error={goalError}
            />
            <PrimaryButton title="Enregistrer l’objectif" onPress={handleSaveGoal} />
          </View>
        )}

        <FormField
          style={{ marginTop: spacing.md }}
          label="Poids du jour (kg)"
          value={weightInput}
          onChangeText={(t) => { setWeightInput(t); if (weightError) setWeightError(null); }}
          keyboardType="decimal-pad"
          placeholder="ex. 72,5"
          error={weightError}
        />
        <PrimaryButton title="Enregistrer le poids" variant="outline" onPress={handleLogWeight} />

        {topFoods.length > 0 && (
          <>
            <Text style={[typography.footnote, styles.sectionTitle, { color: colors.secondaryLabel }]}>
              ALIMENTS LES PLUS AJOUTÉS
            </Text>
            <Rule weight="regular" />
            {topFoods.map((f) => (
              <View key={f.name}>
                <View style={styles.dayRow}>
                  <Text style={[typography.body, { color: colors.label, flex: 1 }]} numberOfLines={1}>{f.name}</Text>
                  <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
                    {f.count}× · {f.kcal} kcal
                  </Text>
                </View>
                <Rule weight="hairline" />
              </View>
            ))}
          </>
        )}
      </ScrollView>
      <KeyboardDoneBar />
      </KeyboardAvoidingView>
      {toast ? <Snackbar message={toast.message} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  title: { marginBottom: spacing.md },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: spacing.xs },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  summary: { marginTop: spacing.sm },
  chartWrap: { marginTop: spacing.md, height: CHART_HEIGHT + 24 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.xs },
  barCol: { flex: 1, alignItems: 'center' },
  barSlot: { height: CHART_HEIGHT, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  selectedRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.md },
  linkBtn: { flexDirection: 'row', alignItems: 'center', minHeight: 44, justifyContent: 'center', paddingLeft: spacing.sm },
  avgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.md, gap: spacing.sm },
  avgMacros: { marginTop: spacing.xs, marginBottom: spacing.sm },
  sectionTitle: { marginTop: spacing.md, marginBottom: spacing.xs, letterSpacing: 0.8 },
  heatGrid: { gap: 6, marginBottom: spacing.md },
  heatRow: { flexDirection: 'row', gap: 6 },
  heatHeader: { flex: 1, textAlign: 'center', fontSize: 11 },
  heatCell: { flex: 1, aspectRatio: 1, borderRadius: 3 },
  goalRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, gap: spacing.sm },
  pressed: { opacity: 0.6 },
});