const FDC_SEARCH_URL = 'https://api.nal.usda.gov/fdc/v1/foods/search';
const TIMEOUT_MS = 10000;

function getApiKey() {
  const key = typeof process !== 'undefined' && process.env ? process.env.EXPO_PUBLIC_USDA_API_KEY : '';
  return String(key || '').trim();
}

export function isUsdaConfigured() {
  return getApiKey().length > 0;
}

function findNutrient(list, numbers) {
  if (!Array.isArray(list)) return null;
  for (const num of numbers) {
    const hit = list.find((n) => String(n?.nutrientNumber || '') === num && Number.isFinite(Number(n?.value)));
    if (hit) return { value: Number(hit.value), unit: String(hit.unitName || '').toUpperCase() };
  }
  return null;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function mapUsdaFood(food) {
  const n = food?.foodNutrients || [];
  const energy = findNutrient(n, ['208', '957', '958']);
  let kcal = null;
  if (energy) {
    kcal = energy.unit === 'KJ' ? Math.round(energy.value / 4.184) : Math.round(energy.value);
  }
  const protein = findNutrient(n, ['203']);
  const fat = findNutrient(n, ['204']);
  const carbs = findNutrient(n, ['205']);
  const sugar = findNutrient(n, ['269', '2000']);
  const sodium = findNutrient(n, ['307']);
  const saltG = sodium ? round2(((sodium.unit === 'G' ? sodium.value * 1000 : sodium.value) * 2.5) / 1000) : 0;

  const unit = String(food?.servingSizeUnit || '').toLowerCase();
  const serving = (unit === 'g' || unit === 'ml') && Number(food?.servingSize) > 0 ? Number(food.servingSize) : 100;

  return {
    barcode: `usda:${food.fdcId}`,
    name: String(food.description || 'Food item').trim(),
    brand: String(food.brandOwner || food.brandName || 'USDA FoodData Central').trim(),
    imageUrl: null,
    servingQuantity: serving,
    incomplete: kcal === null,
    nutriScore: null,
    ingredients: String(food.ingredients || '').trim(),
    nutriments: {
      kcal: kcal ?? 0,
      protein: protein ? round1(protein.value) : 0,
      carbs: carbs ? round1(carbs.value) : 0,
      fat: fat ? round1(fat.value) : 0,
      sugar: sugar ? round1(sugar.value) : 0,
      salt: saltG,
    },
  };
}

export async function searchUsdaFoods(query, externalSignal) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, reason: 'NO_API_KEY', products: [] };

  const clean = String(query || '').trim();
  if (clean.length < 2) return { ok: true, products: [] };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      return { ok: false, reason: 'ABORTED', products: [] };
    }
    externalSignal.addEventListener('abort', onAbort);
  }

  try {
    const res = await fetch(`${FDC_SEARCH_URL}?api_key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: clean,
        pageSize: 10,
        dataType: ['Foundation', 'SR Legacy', 'Branded'],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}`, products: [] };
    const data = await res.json();
    const list = Array.isArray(data?.foods)
      ? data.foods.map(mapUsdaFood).filter((p) => !p.incomplete)
      : [];
    return { ok: true, products: list };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, reason: externalSignal?.aborted ? 'ABORTED' : 'TIMEOUT', products: [] };
    }
    return { ok: false, reason: 'NETWORK', products: [] };
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
  }
}

export async function fetchUsdaFoodByBarcode(rawBarcode) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, reason: 'NO_API_KEY' };

  const target = String(rawBarcode || '').replace(/^0+/, '').trim();
  if (!target) return { ok: false, reason: 'NOT_FOUND' };

  const res = await searchUsdaFoods(rawBarcode);
  if (!res.ok) return { ok: false, reason: res.reason };
  return { ok: false, reason: 'NOT_FOUND' };
}