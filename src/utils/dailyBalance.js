// src/utils/dailyBalance.js

// MET moyen selon le type d'effort
export const EXERCISE_METS = {
  strength: 5.0, // Musculation / squats
  cardio: 8.0,   // Course / vélo / corde
  boxing: 9.0,   // Boxe / sac / sparring
  walking: 3.5,  // Marche
  stretching: 2.5,
};

export function estimateBurnedCalories({ durationMin = 30, weightKg = 75, met = 5.0 }) {
  // Formule standard : kcal = MET * poids(kg) * durée(heures)
  return Math.round(met * weightKg * (durationMin / 60));
}

export function computeDailyBalance({
  meals = [],
  workouts = [],
  calorieGoal = 2000,
}) {
  const consumed = meals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
  const burned = workouts.reduce((sum, w) => sum + (Number(w.caloriesBurned) || 0), 0);
  const net = consumed - burned;
  const remaining = calorieGoal - net;

  const protein = meals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);
  const carbs = meals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0);
  const fat = meals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0);

  return {
    consumed: Math.round(consumed),
    burned: Math.round(burned),
    net: Math.round(net),
    remaining: Math.round(remaining),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    status:
      remaining > 150
        ? 'déficit'
        : remaining < -150
          ? 'surplus'
          : 'objectif atteint',
  };
}