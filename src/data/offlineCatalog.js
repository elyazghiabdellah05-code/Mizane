import ciqualRows from './ciqual.json';
import swissRows from './swiss.json';
import tmcaRows from './tmca.json';

// Format compact : [id, nom, kcal, proteines, glucides, lipides, sucres, sel, fibres]
export const OFFLINE_SOURCES = {
  tmca: {
    prefix: 'tmca:',
    brand: 'TMCA (HCP / FAO)',
    attribution: 'HCP & FAO. 2026. Table Marocaine de Composition des Aliments.',
  },
  ciqual: {
    prefix: 'ciqual:',
    brand: 'Ciqual (ANSES)',
    attribution: 'Anses. 2025. Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte 2.0).',
  },
  swiss: {
    prefix: 'swiss:',
    brand: 'OSAV (Suisse)',
    attribution: 'OSAV/FSVO. 2026. Base de donn\u00e9es suisse des valeurs nutritives V 7.1.',
  },
};

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2019]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function numOrZero(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function buildEntry(row, sourceKey) {
  if (!Array.isArray(row) || row.length < 3) return null;
  const [id, name, kcal, protein, carbs, fat, sugar, salt] = row;
  const meta = OFFLINE_SOURCES[sourceKey];
  if (!meta || id == null || !name) return null;

  const kcalMissing = kcal === null || kcal === undefined || kcal === '' || !Number.isFinite(Number(kcal));
  const cleanName = String(name).trim();
  const norm = normalizeSearchText(cleanName);

  return {
    norm,
    words: norm.split(' ').filter(Boolean),
    source: sourceKey,
    product: {
      barcode: `${meta.prefix}${id}`,
      name: cleanName,
      brand: meta.brand,
      imageUrl: null,
      servingQuantity: 100,
      incomplete: kcalMissing,
      nutriScore: null,
      ingredients: '',
      nutriments: {
        kcal: numOrZero(kcal),
        protein: numOrZero(protein),
        carbs: numOrZero(carbs),
        fat: numOrZero(fat),
        sugar: numOrZero(sugar),
        salt: numOrZero(salt),
      },
    },
  };
}

const INDEX = [
  ...(Array.isArray(tmcaRows) ? tmcaRows.map((r) => buildEntry(r, 'tmca')) : []),
  ...(Array.isArray(ciqualRows) ? ciqualRows.map((r) => buildEntry(r, 'ciqual')) : []),
  ...(Array.isArray(swissRows) ? swissRows.map((r) => buildEntry(r, 'swiss')) : []),
].filter((item) => item && !item.product.incomplete);

const BY_ID = new Map(INDEX.map((item) => [item.product.barcode, item.product]));
const SOURCE_PENALTY = { tmca: 0, ciqual: 0.05, swiss: 0.1 };

export function isOfflineId(barcode) {
  const id = String(barcode || '').trim().toLowerCase();
  return Object.values(OFFLINE_SOURCES).some((src) => id.startsWith(src.prefix));
}

export function getOfflineProduct(barcode) {
  const id = String(barcode || '').trim();
  return BY_ID.get(id) || null;
}

export function getOfflineCatalogCounts() {
  return {
    tmca: Array.isArray(tmcaRows) ? tmcaRows.length : 0,
    ciqual: Array.isArray(ciqualRows) ? ciqualRows.length : 0,
    swiss: Array.isArray(swissRows) ? swissRows.length : 0,
    total: INDEX.length,
  };
}

export function searchOfflineCatalog(query, limit = 15) {
  const qNorm = normalizeSearchText(query);
  if (qNorm.length < 2 || INDEX.length === 0) return [];
  const tokens = qNorm.split(' ').filter(Boolean);

  const scored = [];
  for (let i = 0; i < INDEX.length; i += 1) {
    const item = INDEX[i];
    let ok = true;
    for (let t = 0; t < tokens.length; t += 1) {
      if (!item.norm.includes(tokens[t])) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    let score = 0;
    if (item.norm === qNorm) score = 0;
    else if (item.norm.startsWith(qNorm)) score = 1;
    else if (item.words.some((w) => w.startsWith(tokens[0]))) score = 2;
    else score = 3;

    const penalty = SOURCE_PENALTY[item.source] ?? 0.2;
    scored.push({
      score: score + penalty,
      len: item.norm.length,
      product: item.product,
    });
  }

  scored.sort((a, b) => (a.score !== b.score ? a.score - b.score : a.len - b.len));
  return scored.slice(0, limit).map((s) => s.product);
}