import { isOfflineId } from '../data/offlineCatalog';

const BASE_URL = 'https://world.openfoodfacts.org/api/v3/product';
const FAST_SEARCH_URL = 'https://search.openfoodfacts.org/search';
const LEGACY_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const FIELDS =
  'code,product_name,brands,image_front_small_url,serving_quantity,nutriments,status,nutriscore_grade,ingredients_text,ingredients_text_fr';
const TIMEOUT_MS = 12000;

function numOrZero(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function mapProduct(p, fallbackBarcode = '') {
  const rawNutr = p.nutriments || {};
  const rawKcal = rawNutr['energy-kcal_100g'] ?? p['energy-kcal_100g'];
  const kcalMissing =
    rawKcal === undefined || rawKcal === null || rawKcal === '' || !Number.isFinite(Number(rawKcal));

  return {
    barcode: String(p.code || fallbackBarcode),
    name: (p.product_name || 'Produit sans nom').trim(),
    brand: Array.isArray(p.brands) ? p.brands.join(', ') : (p.brands || '').trim(),
    imageUrl: p.image_front_small_url || null,
    servingQuantity: Number(p.serving_quantity) > 0 ? Number(p.serving_quantity) : 100,
    incomplete: kcalMissing,
    nutriScore: /^[a-e]$/i.test(String(p.nutriscore_grade || '')) ? String(p.nutriscore_grade).toUpperCase() : null,
    ingredients: String(p.ingredients_text_fr || p.ingredients_text || '').trim(),
    nutriments: {
      kcal: numOrZero(rawKcal),
      protein: numOrZero(rawNutr.proteins_100g),
      carbs: numOrZero(rawNutr.carbohydrates_100g),
      fat: numOrZero(rawNutr.fat_100g),
      sugar: numOrZero(rawNutr.sugars_100g),
      salt: numOrZero(rawNutr.salt_100g),
    },
  };
}

export async function fetchProductByBarcode(rawBarcode) {
  const barcode = String(rawBarcode || '').trim();
  if (!barcode || isOfflineId(barcode)) return { ok: false, reason: 'NOT_FOUND' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const url = `${BASE_URL}/${encodeURIComponent(barcode)}?fields=${FIELDS}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mizane/1.0 (projet etudiant)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (response.status === 404) return { ok: false, reason: 'NOT_FOUND' };
    if (!response.ok) return { ok: false, reason: `HTTP ${response.status}` };

    const data = await response.json();
    if (!data || data.status === 0 || data.status === 'failure' || !data.product) {
      return { ok: false, reason: 'NOT_FOUND' };
    }

    const product = mapProduct(data.product, barcode);
    if (product.incomplete) return { ok: false, reason: 'INCOMPLETE', product };
    return { ok: true, product };
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, reason: 'TIMEOUT' };
    return { ok: false, reason: 'NETWORK' };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'Mizane/1.0 (projet etudiant)',
      Accept: 'application/json',
    },
    signal,
  });
  if (!response.ok) return { ok: false, status: response.status };
  const data = await response.json();
  return { ok: true, data };
}

export async function searchProductsByName(query, externalSignal) {
  const clean = String(query || '').trim();
  if (!clean) return { ok: true, products: [] };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      return { ok: false, reason: 'ABORTED', products: [] };
    }
    externalSignal.addEventListener('abort', onExternalAbort);
  }

  try {
    const fastUrl = `${FAST_SEARCH_URL}?q=${encodeURIComponent(clean)}&page_size=12&fields=${FIELDS}`;
    const fastRes = await fetchJson(fastUrl, controller.signal);

    if (fastRes.ok && Array.isArray(fastRes.data?.hits)) {
      const list = fastRes.data.hits
        .filter((p) => p && p.code && p.product_name)
        .map((p) => mapProduct(p))
        .filter((p) => !p.incomplete);
      return { ok: true, products: list };
    }

    const legacyUrl = `${LEGACY_SEARCH_URL}?search_terms=${encodeURIComponent(clean)}&search_simple=1&action=process&json=1&page_size=12&fields=${FIELDS}`;
    const legacyRes = await fetchJson(legacyUrl, controller.signal);

    if (!legacyRes.ok) {
      return { ok: false, reason: `HTTP ${legacyRes.status}`, products: [] };
    }

    const list = Array.isArray(legacyRes.data?.products)
      ? legacyRes.data.products
          .filter((p) => p && p.code && p.product_name)
          .map((p) => mapProduct(p))
          .filter((p) => !p.incomplete)
      : [];

    return { ok: true, products: list };
  } catch (err) {
    if (externalSignal?.aborted) return { ok: false, reason: 'ABORTED', products: [] };
    if (err && err.name === 'AbortError') return { ok: false, reason: 'TIMEOUT', products: [] };
    return { ok: false, reason: 'NETWORK', products: [] };
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}