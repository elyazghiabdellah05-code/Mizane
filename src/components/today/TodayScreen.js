// src/screens/TodayScreen.js
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BodyImpact3D from '../components/today/BodyImpact3D';
import DailyBalanceCard from '../components/today/DailyBalanceCard';
import { computeDailyBalance } from '../utils/dailyBalance';

const WORKOUTS_KEY = '@mizane_workouts';

export default function TodayScreen({
  todayMeals = [],
  goals = { calories: 2000 },
}) {
  const [todayWorkouts, setTodayWorkouts] = useState([]);

  const loadTodayWorkouts = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(WORKOUTS_KEY);
      const all = raw ? JSON.parse(raw) : [];
      const todayKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
      setTodayWorkouts(all.filter((w) => w.date === todayKey));
    } catch (e) {
      console.error('Erreur chargement exercices:', e);
    }
  }, []);

  // Recharge automatiquement à chaque retour sur l'onglet "Aujourd'hui"
  useFocusEffect(
    useCallback(() => {
      loadTodayWorkouts();
    }, [loadTodayWorkouts])
  );

  const removeWorkout = async (id) => {
    try {
      const raw = await AsyncStorage.getItem(WORKOUTS_KEY);
      const all = raw ? JSON.parse(raw) : [];
      const updated = all.filter((w) => w.id !== id);
      await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(updated));
      loadTodayWorkouts();
    } catch (e) {
      console.error('Erreur suppression exercice:', e);
    }
  };

  const totalBurned = todayWorkouts.reduce(
    (sum, w) => sum + (Number(w.caloriesBurned) || 0),
    0
  );

  const balance = computeDailyBalance({
    meals: todayMeals,
    workouts: todayWorkouts,
    calorieGoal: goals.calories || 2000,
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.header}>Aujourd'hui</Text>

        {/* Bilan du jour : Repas - Exercices = Net */}
        <DailyBalanceCard
          balance={balance}
          workoutCount={todayWorkouts.length}
        />

        {/* Corps corporel 3D */}
        <View style={styles.bodyWrap}>
          <BodyImpact3D />
        </View>

        {/* Exercices du jour juste en dessous du corps 3D */}
        <View style={workoutStyles.section}>
          <View style={workoutStyles.header}>
            <Text style={workoutStyles.title}>Exercices du jour</Text>
            <Text style={workoutStyles.total}>−{totalBurned} kcal</Text>
          </View>

          {todayWorkouts.length === 0 ? (
            <Text style={workoutStyles.empty}>
              Aucun exercice ajouté aujourd'hui.
            </Text>
          ) : (
            todayWorkouts.map((w) => (
              <View key={w.id} style={workoutStyles.item}>
                <View style={{ flex: 1 }}>
                  <Text style={workoutStyles.name}>{w.name}</Text>
                  <Text style={workoutStyles.meta}>
                    {w.durationMin} min • {w.caloriesBurned} kcal brûlées
                  </Text>
                </View>
                <Pressable onPress={() => removeWorkout(w.id)}>
                  <Text style={workoutStyles.remove}>Supprimer</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111413' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  header: {
    fontSize: 26,
    fontWeight: '700',
    color: '#F2F5F4',
    marginTop: 12,
    marginBottom: 8,
  },
  bodyWrap: {
    marginTop: 8,
    marginBottom: 4,
  },
});

const workoutStyles = StyleSheet.create({
  section: {
    backgroundColor: '#191E1C',
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#262E2B',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { color: '#F2F5F4', fontSize: 16, fontWeight: '700' },
  total: { color: '#78C29F', fontSize: 15, fontWeight: '700' },
  empty: { color: '#8D9995', fontSize: 13 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#262E2B',
  },
  name: { color: '#F2F5F4', fontSize: 14, fontWeight: '600' },
  meta: { color: '#9BA6A2', fontSize: 12, marginTop: 2 },
  remove: { color: '#F28B82', fontSize: 12, fontWeight: '600' },
});