// src/screens/ExercisesScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  fetchAllExercises,
  getExerciseImageUrl,
} from '../services/exercisesApi';
import {
  EXERCISE_METS,
  estimateBurnedCalories,
} from '../utils/dailyBalance';

const WORKOUTS_KEY = '@mizane_workouts';

const MUSCLE_FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'quadriceps', label: 'Jambes' },
  { key: 'chest', label: 'Pecs' },
  { key: 'lats', label: 'Dos' },
  { key: 'shoulders', label: 'Épaules' },
  { key: 'biceps', label: 'Biceps' },
  { key: 'triceps', label: 'Triceps' },
  { key: 'abdominals', label: 'Abdos' },
];

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export default function ExercisesScreen({
  onSelectExercise,
  userWeightKg = 75,
}) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('squat');
  const [muscle, setMuscle] = useState('all');
  const [selected, setSelected] = useState(null);
  const [durationMin, setDurationMin] = useState('30');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchAllExercises();
        if (active) setExercises(data);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q));
      const matchMuscle =
        muscle === 'all' ||
        (ex.primaryMuscles && ex.primaryMuscles.includes(muscle));
      return matchQuery && matchMuscle;
    });
  }, [exercises, query, muscle]);

  const handleAddWorkout = async () => {
    if (!selected) return;

    const mins = Math.max(1, parseInt(durationMin, 10) || 30);
    const category = selected.category || 'strength';
    const met = EXERCISE_METS[category] || 5.0;

    const workoutEntry = {
      id: Date.now().toString(),
      date: getTodayKey(),
      name: selected.name,
      category,
      primaryMuscles: selected.primaryMuscles || [],
      equipment: selected.equipment || '',
      durationMin: mins,
      caloriesBurned: estimateBurnedCalories({
        durationMin: mins,
        weightKg: userWeightKg,
        met,
      }),
    };

    try {
      if (onSelectExercise) {
        onSelectExercise(workoutEntry);
      } else {
        const raw = await AsyncStorage.getItem(WORKOUTS_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const updated = [workoutEntry, ...existing];
        await AsyncStorage.setItem(WORKOUTS_KEY, JSON.stringify(updated));
      }

      Alert.alert(
        'Exercice ajouté',
        `${workoutEntry.name} (${workoutEntry.durationMin} min • ${workoutEntry.caloriesBurned} kcal)`
      );
      setSelected(null);
      setDurationMin('30');
    } catch (e) {
      Alert.alert('Erreur', "Impossible d'enregistrer l'exercice.");
    }
  };

  const renderItem = ({ item }) => {
    const thumb = item.images?.[0] ? getExerciseImageUrl(item.images[0]) : null;
    return (
      <Pressable
        style={styles.card}
        onPress={() => {
          setDurationMin('30');
          setSelected(item);
        }}
      >
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Text style={styles.thumbText}>Ex</Text>
          </View>
        )}
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.cardMeta}>
            {(item.primaryMuscles || []).join(', ')}
            {item.equipment ? ` • ${item.equipment}` : ''}
          </Text>
          {item.level ? (
            <Text style={styles.badge}>{item.level}</Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Exercices</Text>

      {/* Barre de recherche */}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Rechercher un exercice (ex: squat, bench...)"
        placeholderTextColor="#7A8682"
        style={styles.search}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {/* Filtres par muscle */}
      <View style={styles.filtersWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {MUSCLE_FILTERS.map((f) => {
            const active = muscle === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setMuscle(f.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Liste */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#78C29F" />
          <Text style={styles.muted}>Chargement des exercices...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id || item.name}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.count}>
              {filtered.length} exercice{filtered.length > 1 ? 's' : ''} trouvé
              {filtered.length > 1 ? 's' : ''}
            </Text>
          }
          ListEmptyComponent={
            <Text style={styles.muted}>Aucun exercice trouvé.</Text>
          }
        />
      )}

      {/* Modal de détails */}
      <Modal
        visible={!!selected}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>{selected?.name}</Text>
              <Text style={styles.cardMeta}>
                Muscles : {(selected?.primaryMuscles || []).join(', ')}
                {selected?.equipment ? ` • ${selected.equipment}` : ''}
              </Text>

              {selected?.images?.[0] && (
                <Image
                  source={{ uri: getExerciseImageUrl(selected.images[0]) }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
              )}

              {/* Saisie de la durée pour le calcul des calories brûlées */}
              <View style={styles.durationBox}>
                <Text style={styles.durationLabel}>Durée (min)</Text>
                <TextInput
                  value={durationMin}
                  onChangeText={setDurationMin}
                  keyboardType="numeric"
                  style={styles.durationInput}
                  placeholder="30"
                  placeholderTextColor="#7A8682"
                />
              </View>

              <Text style={styles.sectionTitle}>Instructions</Text>
              {(selected?.instructions || []).map((step, i) => (
                <Text key={i} style={styles.step}>
                  {i + 1}. {step}
                </Text>
              ))}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.primaryBtn} onPress={handleAddWorkout}>
                <Text style={styles.primaryBtnText}>
                  + Ajouter à ma séance
                </Text>
              </Pressable>
              <Pressable
                style={styles.closeBtn}
                onPress={() => setSelected(null)}
              >
                <Text style={styles.closeBtnText}>Fermer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111413', paddingHorizontal: 16 },
  header: {
    fontSize: 26,
    fontWeight: '700',
    color: '#F2F5F4',
    marginTop: 12,
    marginBottom: 12,
  },
  search: {
    backgroundColor: '#1B211F',
    color: '#F2F5F4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2A3330',
  },
  filtersWrap: { marginVertical: 12 },
  filters: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#1B211F',
    borderWidth: 1,
    borderColor: '#2A3330',
  },
  chipActive: { backgroundColor: '#78C29F', borderColor: '#78C29F' },
  chipText: { color: '#C5CECB', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#0E1412' },
  count: { color: '#8D9995', fontSize: 13, marginBottom: 8 },
  list: { paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    backgroundColor: '#191E1C',
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#262E2B',
    gap: 12,
    alignItems: 'center',
  },
  thumb: { width: 68, height: 68, borderRadius: 10, backgroundColor: '#262E2B' },
  thumbPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  thumbText: { color: '#78C29F', fontWeight: '700' },
  cardBody: { flex: 1 },
  cardTitle: { color: '#F2F5F4', fontSize: 15, fontWeight: '700' },
  cardMeta: { color: '#9BA6A2', fontSize: 12, marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    color: '#78C29F',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  muted: { color: '#8D9995', fontSize: 14 },
  errorText: { color: '#F28B82', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#161B19',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: '#2A3330',
  },
  modalTitle: { color: '#F2F5F4', fontSize: 20, fontWeight: '700' },
  modalImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginVertical: 14,
    backgroundColor: '#222926',
  },
  durationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1B211F',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#2A3330',
  },
  durationLabel: { color: '#DCE3E1', fontSize: 14, fontWeight: '600' },
  durationInput: {
    backgroundColor: '#111413',
    color: '#78C29F',
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 70,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#2A3330',
  },
  sectionTitle: {
    color: '#78C29F',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  step: { color: '#DCE3E1', fontSize: 14, lineHeight: 21, marginBottom: 6 },
  modalActions: { marginTop: 14, gap: 8 },
  primaryBtn: {
    backgroundColor: '#78C29F',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#0E1412', fontWeight: '700', fontSize: 15 },
  closeBtn: {
    backgroundColor: '#222926',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeBtnText: { color: '#F2F5F4', fontWeight: '600', fontSize: 14 },
});