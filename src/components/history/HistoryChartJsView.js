import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { spacing, typography } from '../../theme/tokens';
import { buildAnalytics, calorieChart, macroStackChart, weightChart } from '../../utils/analytics';
import Segmented from '../Segmented';
import ChartCanvas from './ChartCanvas';

const RANGES = [
  { key: '7', label: '7 jours' },
  { key: '28', label: '28 jours' },
];

function Card({ title, colors, children }) {
  return (
    <View style={[styles.card, { backgroundColor: colors.elevated, borderColor: colors.hairline }]}>
      <Text style={[typography.headline, { color: colors.label, marginBottom: spacing.sm }]}>{title}</Text>
      {children}
    </View>
  );
}

export default function HistoryChartJsView() {
  const { colors } = useTheme();
  const { meals, goal, weightLog, weightGoal } = useNutrition();
  const [range, setRange] = useState('7');

  // « Aujourd'hui » est recalculé à chaque rendu pour suivre le changement de jour.
  const todayStamp = new Date().toDateString();
  const analytics = useMemo(
    () => buildAnalytics({ meals, weightLog, days: Number(range), endDate: new Date(todayStamp) }),
    [meals, weightLog, range, todayStamp]
  );
  const calories = useMemo(() => calorieChart(analytics, goal.kcal, colors), [analytics, goal.kcal, colors]);
  const macros = useMemo(() => macroStackChart(analytics, colors), [analytics, colors]);
  const weight = useMemo(() => weightChart(analytics, weightGoal, colors), [analytics, weightGoal, colors]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={[typography.largeTitle, styles.title, { color: colors.label }]}>Analytics</Text>
      <Segmented options={RANGES} value={range} onChange={(k) => { Haptics.selectionAsync(); setRange(k); }} />
      <Text style={[typography.footnote, typography.tabular, styles.summary, { color: colors.secondaryLabel }]}>
        {analytics.loggedDays}/{range} jours renseignés · moyenne {analytics.averageKcal} kcal · objectif {goal.kcal} kcal
      </Text>

      <Card title="Calories consommées vs objectif" colors={colors}>
        <ChartCanvas config={calories} accessibilityLabel={`Calories sur ${range} jours, objectif ${goal.kcal} kilocalories`} />
      </Card>

      <Card title="Macronutriments (g)" colors={colors}>
        <ChartCanvas config={macros} accessibilityLabel={`Protéines, glucides et lipides sur ${range} jours`} />
      </Card>

      <Card title="Suivi du poids" colors={colors}>
        {weight ? (
          <ChartCanvas config={weight} accessibilityLabel={`Évolution du poids sur ${range} jours`} />
        ) : (
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
            Aucune pesée sur cette période. Ajoutez votre poids dans la vue Classique.
          </Text>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  title: { marginBottom: spacing.md },
  summary: { marginVertical: spacing.sm },
  card: { borderWidth: 1, borderRadius: 14, padding: spacing.md, marginBottom: spacing.md },
});
