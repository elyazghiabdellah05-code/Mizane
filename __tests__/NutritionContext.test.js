jest.mock('../src/storage/storage', () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user' } }),
}));

import {
  nutritionReducer,
  cacheWithLimit,
  MAX_CACHED_PRODUCTS,
  MAX_RECENT_SEARCHES,
  DEFAULT_GOAL,
} from '../src/context/NutritionContext';

const emptyState = () =>
  nutritionReducer(
    { goal: DEFAULT_GOAL },
    { type: 'HYDRATE', payload: {} }
  );

describe('nutritionReducer', () => {
  test('cacheWithLimit enforces LRU cap while keeping custom and favorite products', () => {
    let products = {
      custom1: { barcode: 'custom1', name: 'Custom', custom: true },
      fav1: { barcode: 'fav1', name: 'Fav' },
    };
    const favorites = ['fav1'];

    for (let i = 0; i < MAX_CACHED_PRODUCTS; i += 1) {
      products = cacheWithLimit(products, { barcode: `p${i}`, name: `Prod ${i}` }, favorites);
    }
    // Touch p0 so p1 becomes the oldest evictable item.
    products = cacheWithLimit(products, { barcode: 'p0', name: 'Prod 0' }, favorites);
    products = cacheWithLimit(products, { barcode: 'p_new', name: 'Prod New' }, favorites);

    expect(products.custom1).toBeDefined();
    expect(products.fav1).toBeDefined();
    expect(products.p0).toBeDefined();
    expect(products.p1).toBeUndefined();
    expect(products.p_new).toBeDefined();
  });

  test('CLEAR_CACHE keeps custom products and removes cached products', () => {
    let state = emptyState();
    state = nutritionReducer(state, {
      type: 'CACHE_PRODUCT',
      product: { barcode: '111', name: 'Cached' },
    });
    state = nutritionReducer(state, {
      type: 'SAVE_CUSTOM_PRODUCT',
      product: { barcode: '2001', name: 'Homemade' },
    });
    state = nutritionReducer(state, { type: 'CLEAR_CACHE' });

    expect(state.products['111']).toBeUndefined();
    expect(state.products['2001']).toBeDefined();
    expect(state.products['2001'].custom).toBe(true);
  });

  test('REMOVE_PRODUCT removes product from cache and favorites', () => {
    let state = emptyState();
    state = nutritionReducer(state, {
      type: 'SAVE_CUSTOM_PRODUCT',
      product: { barcode: '2002', name: 'Cake' },
    });
    state = nutritionReducer(state, { type: 'TOGGLE_FAVORITE', barcode: '2002' });
    expect(state.favorites).toContain('2002');

    state = nutritionReducer(state, { type: 'REMOVE_PRODUCT', barcode: '2002' });
    expect(state.products['2002']).toBeUndefined();
    expect(state.favorites).not.toContain('2002');
  });

  test('ADD_RECENT_SEARCH deduplicates accent/case-insensitively, trims, ignores short, and caps length', () => {
    let state = emptyState();
    state = nutritionReducer(state, { type: 'ADD_RECENT_SEARCH', query: 'a' });
    expect(state.recentSearches).toEqual([]);

    // 7 distinct terms + 1 duplicate ('the' matches 'Thé') so 'Harira' is evicted.
    ['Harira', 'Thé', 'Poulet', 'Msemen', 'Bissara', 'Zaalouk', 'Tajine', 'the'].forEach((q) => {
      state = nutritionReducer(state, { type: 'ADD_RECENT_SEARCH', query: `  ${q}  ` });
    });

    expect(state.recentSearches.length).toBe(MAX_RECENT_SEARCHES);
    expect(state.recentSearches[0]).toBe('the');
    expect(state.recentSearches).not.toContain('Thé');
    expect(state.recentSearches).not.toContain('Harira');

    state = nutritionReducer(state, { type: 'CLEAR_RECENT_SEARCHES' });
    expect(state.recentSearches).toEqual([]);
  });

  test('SAVE_COMBO, UPDATE_COMBO, and REMOVE_COMBO manage saved meals cleanly', () => {
    let state = emptyState();
    state = nutritionReducer(state, {
      type: 'SAVE_COMBO',
      combo: { id: 'c1', name: 'Petit-déj', items: [], totalKcal: 420 },
    });
    expect(state.combos[0].name).toBe('Petit-déj');

    state = nutritionReducer(state, {
      type: 'UPDATE_COMBO',
      combo: { id: 'c1', name: '   ' },
    });
    expect(state.combos[0].name).toBe('Petit-déj');

    state = nutritionReducer(state, {
      type: 'UPDATE_COMBO',
      combo: { id: 'c1', name: 'Ftour complet' },
    });
    expect(state.combos[0].name).toBe('Ftour complet');

    state = nutritionReducer(state, { type: 'REMOVE_COMBO', id: 'c1' });
    expect(state.combos).toEqual([]);
  });

  test('SET_WATER clamps between 0 and 12 and ADD_MEAL respects silent flag', () => {
    let state = emptyState();
    state = nutritionReducer(state, { type: 'SET_WATER', dateKey: '2026-12-22', cups: 20 });
    expect(state.waterByDate['2026-12-22']).toBe(12);
    state = nutritionReducer(state, { type: 'SET_WATER', dateKey: '2026-12-22', cups: -3 });
    expect(state.waterByDate['2026-12-22']).toBe(0);

    state = nutritionReducer(state, {
      type: 'ADD_MEAL',
      silent: true,
      meal: { id: 'm1', name: 'Harira', nutrients: { kcal: 204 } },
    });
    expect(state.meals.length).toBe(1);
    expect(state.toast).toBeNull();

    state = nutritionReducer(state, {
      type: 'ADD_MEAL',
      meal: { id: 'm2', name: 'Msemen', nutrients: { kcal: 284 } },
    });
    expect(state.toast.message).toContain('Msemen');
  });
});
