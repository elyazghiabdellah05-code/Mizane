// src/services/exercisesApi.js
const EXERCISES_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const IMAGES_BASE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

let cachedExercises = null;

export async function fetchAllExercises() {
  if (cachedExercises) return cachedExercises;

  const response = await fetch(EXERCISES_URL);
  if (!response.ok) {
    throw new Error('Impossible de charger les exercices');
  }
  const data = await response.json();
  cachedExercises = data;
  return data;
}

export function getExerciseImageUrl(imagePath) {
  if (!imagePath) return null;
  return `${IMAGES_BASE_URL}${imagePath}`;
}