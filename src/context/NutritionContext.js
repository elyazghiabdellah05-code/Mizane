import React, { createContext, useContext, useEffect, useReducer, useCallback, useMemo, useRef } from 'react';
import { get, set } from '../storage/storage';
import { useAuth } from './AuthContext';
import { toDateKey } from '../utils/nutrition';
import { KEYS } from '../storage/keys';

export const DEFAULT_GOAL = { kcal: 2000, protein: 120, carbs: 220, fat: 65 };
export const MAX_CACHED_PRODUCTS = 150;
export const MAX_RECENT_SEARCHES = 6;

const initialState = {
  goal: DEFAULT_GOAL,
  meals: [],
  products: {},
  pendingLookups: [],
  waterByDate: {},
  favorites: [],
  recentSearches: [],
  weightLog: [],
  combos: [],
  weightGoal: null,
  reminders: { hydration: false, meals: false },
  onboarded: true,
  toast: null,
};

function normQueryKey(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function cacheWithLimit(products, product, favorites = []) {
  const next = { ...products };
  // Supprime puis réinsère la clé pour refléter la récence d'accès.
  delete next[product.barcode];
  next[product.barcode] = product;

  const favSet = new Set(favorites);
  const evictable = Object.keys(next).filter((k) => {
    const item = next[k];
    return item && !item.custom && !favSet.has(k);
  });

  if (evictable.length > MAX_CACHED_PRODUCTS) {
    const overflow = evictable.length - MAX_CACHED_PRODUCTS;
    for (let i = 0; i < overflow; i += 1) {
      delete next[evictable[i]];
    }
  }
  return next;
}

function buildDemoMeals() {
  const templates = [
    {
      name: "Démo : Flocons d'avoine",
      brand: 'Cuisine démo',
      mealType: 'breakfast',
      grams: 80,
      imageUrl: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=200&q=80',
      nutrients: { kcal: 310, protein: 11, carbs: 54, fat: 5.5, sugar: 1, salt: 0.1 },
    },
    {
      name: 'Démo : Poulet et riz',
      brand: 'Cuisine démo',
      mealType: 'lunch',
      grams: 320,
      imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80',
      nutrients: { kcal: 590, protein: 46, carbs: 64, fat: 15, sugar: 4, salt: 1.4 },
    },
    {
      name: 'Démo : Yaourt grec',
      brand: 'Laiterie démo',
      mealType: 'snack',
      grams: 170,
      imageUrl: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=200&q=80',
      nutrients: { kcal: 150, protein: 16, carbs: 9, fat: 5, sugar: 6, salt: 0.2 },
    },
    {
      name: 'Démo : Saumon et pommes de terre',
      brand: 'Cuisine démo',
      mealType: 'dinner',
      grams: 340,
      imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=200&q=80',
      nutrients: { kcal: 680, protein: 44, carbs: 48, fat: 33, sugar: 3, salt: 1.2 },
    },
  ];
  const extraSnack = {
    name: 'Démo : Chocolat noir',
    brand: 'Épicerie démo',
    mealType: 'snack',
    grams: 100,
    imageUrl: 'https://images.unsplash.com/photo-1511381939415-e44015466834?w=200&q=80',
    nutrients: { kcal: 540, protein: 7, carbs: 46, fat: 36, sugar: 28, salt: 0.1 },
  };

  const meals = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - offset);
    const items = offset === 2 || offset === 5 ? [...templates, extraSnack] : templates;
    items.forEach((tpl, idx) => {
      const logged = new Date(day);
      logged.setHours(8 + idx * 3, 15, 0, 0);
      meals.push({
        id: `demo_${offset}_${idx}_${Date.now()}`,
        barcode: `0000000000${offset}${idx}`,
        name: tpl.name,
        brand: tpl.brand,
        imageUrl: tpl.imageUrl,
        grams: tpl.grams,
        nutrients: tpl.nutrients,
        loggedAt: logged.toISOString(),
        mealType: tpl.mealType,
      });
    });
  }
  return meals;
}

function buildDemoWeights() {
  const weights = [71.4, 71.2, 71.1, 70.9, 70.8, 70.6, 70.5];
  const now = new Date();
  return weights.map((kg, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (weights.length - 1 - idx));
    return { dateKey: toDateKey(d), kg };
  });
}

export function nutritionReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return {
        goal: action.payload.goal || DEFAULT_GOAL,
        meals: Array.isArray(action.payload.meals) ? action.payload.meals : [],
        products: action.payload.products || {},
        pendingLookups: Array.isArray(action.payload.pendingLookups)
          ? action.payload.pendingLookups
          : [],
        waterByDate: action.payload.waterByDate || {},
        favorites: Array.isArray(action.payload.favorites) ? action.payload.favorites : [],
        recentSearches: Array.isArray(action.payload.recentSearches)
          ? action.payload.recentSearches.slice(0, MAX_RECENT_SEARCHES)
          : [],
        weightLog: Array.isArray(action.payload.weightLog) ? action.payload.weightLog : [],
        combos: Array.isArray(action.payload.combos) ? action.payload.combos : [],
        weightGoal: Number.isFinite(action.payload.weightGoal) ? action.payload.weightGoal : null,
        reminders: { hydration: false, meals: false, ...(action.payload.reminders || {}) },
        onboarded: action.payload.onboarded ?? false,
        toast: null,
      };
    case 'SET_GOAL':
      return { ...state, goal: { ...state.goal, ...action.goal } };
    case 'ADD_MEAL':
      return {
        ...state,
        meals: [action.meal, ...state.meals],
        toast: action.silent
          ? state.toast
          : {
              id: Date.now(),
              message: `Ajouté : ${action.meal.name} · ${action.meal.nutrients?.kcal || 0} kcal`,
            },
      };
    case 'UPDATE_MEAL':
      return {
        ...state,
        meals: state.meals.map((m) => (m.id === action.meal.id ? { ...m, ...action.meal } : m)),
        toast: {
          id: Date.now(),
          message: `Modifié : ${action.meal.name} · ${action.meal.nutrients?.kcal || 0} kcal`,
        },
      };
    case 'REMOVE_MEAL':
      return { ...state, meals: state.meals.filter((m) => m.id !== action.id) };
    case 'CACHE_PRODUCT':
      return {
        ...state,
        products: cacheWithLimit(state.products, action.product, state.favorites),
      };
    case 'CLEAR_CACHE': {
      // Les produits créés par l'utilisateur ne sont jamais effacés avec le cache.
      const kept = {};
      Object.values(state.products).forEach((p) => {
        if (p.custom) kept[p.barcode] = p;
      });
      return { ...state, products: kept };
    }
    case 'SAVE_CUSTOM_PRODUCT': {
      const product = { ...action.product, custom: true, incomplete: false };
      return {
        ...state,
        products: { ...state.products, [product.barcode]: product },
        toast: { id: Date.now(), message: `Produit « ${product.name} » enregistré` },
      };
    }
    case 'REMOVE_PRODUCT': {
      const rest = { ...state.products };
      delete rest[action.barcode];
      return {
        ...state,
        products: rest,
        favorites: state.favorites.filter((b) => b !== action.barcode),
        toast: { id: Date.now(), message: 'Produit supprimé' },
      };
    }
    case 'SET_WEIGHT_GOAL':
      return { ...state, weightGoal: action.kg };
    case 'SET_REMINDERS':
      return { ...state, reminders: { ...state.reminders, ...action.reminders } };
    case 'QUEUE_LOOKUP':
      if (state.pendingLookups.includes(action.barcode)) return state;
      return { ...state, pendingLookups: [...state.pendingLookups, action.barcode] };
    case 'CLEAR_QUEUE':
      return { ...state, pendingLookups: [] };
    case 'SET_WATER':
      return {
        ...state,
        waterByDate: {
          ...state.waterByDate,
          [action.dateKey]: Math.max(0, Math.min(12, action.cups)),
        },
      };
    case 'TOGGLE_FAVORITE': {
      const exists = state.favorites.includes(action.barcode);
      return {
        ...state,
        favorites: exists
          ? state.favorites.filter((b) => b !== action.barcode)
          : [action.barcode, ...state.favorites],
      };
    }
    case 'ADD_RECENT_SEARCH': {
      const raw = String(action.query || '').trim().replace(/\s+/g, ' ');
      if (raw.length < 2) return state;
      const key = normQueryKey(raw);
      const current = Array.isArray(state.recentSearches) ? state.recentSearches : [];
      const deduped = current.filter((item) => normQueryKey(item) !== key);
      const next = [raw, ...deduped].slice(0, MAX_RECENT_SEARCHES);
      if (next.length === current.length && next.every((v, idx) => v === current[idx])) {
        return state;
      }
      return { ...state, recentSearches: next };
    }
    case 'CLEAR_RECENT_SEARCHES':
      if (!state.recentSearches || state.recentSearches.length === 0) return state;
      return { ...state, recentSearches: [] };
    case 'LOG_WEIGHT': {
      const filtered = state.weightLog.filter((w) => w.dateKey !== action.dateKey);
      const next = [...filtered, { dateKey: action.dateKey, kg: action.kg }].sort((a, b) =>
        a.dateKey.localeCompare(b.dateKey)
      );
      return { ...state, weightLog: next };
    }
    case 'SAVE_COMBO':
      return {
        ...state,
        combos: [action.combo, ...state.combos],
        toast: { id: Date.now(), message: `Combo « ${action.combo.name} » enregistré` },
      };
    case 'UPDATE_COMBO': {
      const target = state.combos.find((c) => c.id === action.combo?.id);
      if (!target) return state;
      const nextName = action.combo.name !== undefined ? String(action.combo.name).trim() : target.name;
      if (!nextName) return state;
      const updated = { ...target, ...action.combo, name: nextName };
      return {
        ...state,
        combos: state.combos.map((c) => (c.id === updated.id ? updated : c)),
        toast: { id: Date.now(), message: `Combo « ${updated.name} » mis à jour` },
      };
    }
    case 'REMOVE_COMBO':
      return { ...state, combos: state.combos.filter((c) => c.id !== action.id) };
    case 'SHOW_TOAST':
      return { ...state, toast: { id: Date.now(), message: action.message } };
    case 'CLEAR_TOAST':
      return { ...state, toast: null };
    case 'SET_ONBOARDED':
      return { ...state, onboarded: true };
    case 'RESTORE_BACKUP':
      return {
        ...state,
        ...action.data,
        toast: { id: Date.now(), message: `Sauvegarde restaurée : ${action.data.meals.length} repas` },
      };
    case 'LOAD_DEMO':
      return {
        ...state,
        meals: buildDemoMeals(),
        weightLog: buildDemoWeights(),
        onboarded: true,
        toast: { id: Date.now(), message: 'Données de démonstration chargées (7 jours)' },
      };
    default:
      return state;
  }
}

const NutritionContext = createContext(null);

export function NutritionProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(nutritionReducer, initialState);
  const hydratedForUser = useRef(null);

  const storageKey = user ? KEYS.userData(user.id) : null;

  useEffect(() => {
    let active = true;
    if (!storageKey) {
      hydratedForUser.current = null;
      dispatch({ type: 'HYDRATE', payload: initialState });
      return undefined;
    }
    get(storageKey, null).then((saved) => {
      if (active) {
        hydratedForUser.current = storageKey;
        dispatch({
          type: 'HYDRATE',
          payload: saved || { ...initialState, onboarded: false },
        });
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey]);

  const persistable = useMemo(
    () => ({
      goal: state.goal,
      meals: state.meals,
      products: state.products,
      pendingLookups: state.pendingLookups,
      waterByDate: state.waterByDate,
      favorites: state.favorites,
      recentSearches: state.recentSearches,
      weightLog: state.weightLog,
      combos: state.combos,
      weightGoal: state.weightGoal,
      reminders: state.reminders,
      onboarded: state.onboarded,
    }),
    [
      state.goal,
      state.meals,
      state.products,
      state.pendingLookups,
      state.waterByDate,
      state.favorites,
      state.recentSearches,
      state.weightLog,
      state.combos,
      state.weightGoal,
      state.reminders,
      state.onboarded,
    ]
  );

  useEffect(() => {
    if (storageKey && hydratedForUser.current === storageKey) {
      set(storageKey, persistable);
    }
  }, [storageKey, persistable]);

  const setGoal = useCallback((goal) => dispatch({ type: 'SET_GOAL', goal }), []);
  const addMeal = useCallback((meal, opts = {}) => dispatch({ type: 'ADD_MEAL', meal, silent: Boolean(opts.silent) }), []);
  const updateMeal = useCallback((meal) => dispatch({ type: 'UPDATE_MEAL', meal }), []);
  const removeMeal = useCallback((id) => dispatch({ type: 'REMOVE_MEAL', id }), []);
  const cacheProduct = useCallback((product) => dispatch({ type: 'CACHE_PRODUCT', product }), []);
  const clearCache = useCallback(() => dispatch({ type: 'CLEAR_CACHE' }), []);
  const saveCustomProduct = useCallback((product) => dispatch({ type: 'SAVE_CUSTOM_PRODUCT', product }), []);
  const removeProduct = useCallback((barcode) => dispatch({ type: 'REMOVE_PRODUCT', barcode }), []);
  const setWeightGoal = useCallback((kg) => dispatch({ type: 'SET_WEIGHT_GOAL', kg }), []);
  const setReminders = useCallback((reminders) => dispatch({ type: 'SET_REMINDERS', reminders }), []);
  const queueLookup = useCallback((barcode) => dispatch({ type: 'QUEUE_LOOKUP', barcode }), []);
  const clearQueue = useCallback(() => dispatch({ type: 'CLEAR_QUEUE' }), []);
  const setWater = useCallback((dateKey, cups) => dispatch({ type: 'SET_WATER', dateKey, cups }), []);
  const toggleFavorite = useCallback((barcode) => dispatch({ type: 'TOGGLE_FAVORITE', barcode }), []);
  const addRecentSearch = useCallback((query) => dispatch({ type: 'ADD_RECENT_SEARCH', query }), []);
  const clearRecentSearches = useCallback(() => dispatch({ type: 'CLEAR_RECENT_SEARCHES' }), []);
  const logWeight = useCallback((dateKey, kg) => dispatch({ type: 'LOG_WEIGHT', dateKey, kg }), []);
  const saveCombo = useCallback((combo) => dispatch({ type: 'SAVE_COMBO', combo }), []);
  const updateCombo = useCallback((combo) => dispatch({ type: 'UPDATE_COMBO', combo }), []);
  const removeCombo = useCallback((id) => dispatch({ type: 'REMOVE_COMBO', id }), []);
  const showToast = useCallback((message) => dispatch({ type: 'SHOW_TOAST', message }), []);
  const clearToast = useCallback(() => dispatch({ type: 'CLEAR_TOAST' }), []);
  const completeOnboarding = useCallback(() => dispatch({ type: 'SET_ONBOARDED' }), []);
  const loadDemo = useCallback(() => dispatch({ type: 'LOAD_DEMO' }), []);
  const restoreBackup = useCallback((data) => dispatch({ type: 'RESTORE_BACKUP', data }), []);

  const value = useMemo(
    () => ({
      ...state,
      setGoal,
      addMeal,
      updateMeal,
      removeMeal,
      cacheProduct,
      clearCache,
      saveCustomProduct,
      removeProduct,
      setWeightGoal,
      setReminders,
      queueLookup,
      clearQueue,
      setWater,
      toggleFavorite,
      addRecentSearch,
      clearRecentSearches,
      logWeight,
      saveCombo,
      updateCombo,
      removeCombo,
      showToast,
      clearToast,
      completeOnboarding,
      loadDemo,
      restoreBackup,
    }),
    [
      state,
      setGoal,
      addMeal,
      updateMeal,
      removeMeal,
      cacheProduct,
      clearCache,
      saveCustomProduct,
      removeProduct,
      setWeightGoal,
      setReminders,
      queueLookup,
      clearQueue,
      setWater,
      toggleFavorite,
      addRecentSearch,
      clearRecentSearches,
      logWeight,
      saveCombo,
      updateCombo,
      removeCombo,
      showToast,
      clearToast,
      completeOnboarding,
      loadDemo,
      restoreBackup,
    ]
  );

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}

export function useNutrition() {
  const ctx = useContext(NutritionContext);
  if (!ctx) throw new Error('useNutrition must be used inside NutritionProvider');
  return ctx;
}
