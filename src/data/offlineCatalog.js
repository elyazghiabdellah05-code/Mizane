import ciqualRows from './ciqual.json';
import moroccanRows from './moroccan.json';
import swissRows from './swiss.json';
import tmcaRows from './tmca.json';

// Format compact : [id, nom, kcal, proteines, glucides, lipides, sucres, sel, fibres]
export const OFFLINE_SOURCES = {
  tmca: {
    prefix: 'tmca:',
    brand: 'TMCA (HCP / FAO)',
    attribution: 'HCP & FAO. 2026. Table Marocaine de Composition des Aliments.',
  },
  ma: {
    prefix: 'ma:',
    brand: 'Cuisine marocaine (estim.)',
    attribution: 'Plats marocains : estimations nutritionnelles indicatives (valeurs moyennes maison).',
  },
  ciqual: {
    prefix: 'ciqual:',
    brand: 'Ciqual (ANSES)',
    attribution: 'Anses. 2025. Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte 2.0).',
  },
  swiss: {
    prefix: 'swiss:',
    brand: 'OSAV (Suisse)',
    attribution: 'OSAV/FSVO. 2026. Base de données suisse des valeurs nutritives V 7.1.',
  },
};

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\u0153/g, 'oe')
    .replace(/\u00e6/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2019]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\byog(?:ou|hu|u)rts?\b/g, (m) => (m.endsWith('s') ? 'yaourts' : 'yaourt'));
}

function stripFrenchPlural(token) {
  if (token.length >= 5 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

function tokenMatchScore(words, norm, token) {
  const tStem = stripFrenchPlural(token);
  let best = Infinity;

  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (w === token) return 0;
    const wStem = stripFrenchPlural(w);
    if (wStem === tStem && (wStem !== w || tStem !== token)) {
      if (0.25 < best) best = 0.25;
    } else if (w.startsWith(token)) {
      if (0.5 < best) best = 0.5;
    }
  }

  if (best < Infinity) return best;
  if (token.length >= 4 && norm.includes(token)) return 2;
  return null;
}

function scoreNormalized(norm, words, qNorm, tokens) {
  let maxToken = 0;
  let sumToken = 0;

  for (let t = 0; t < tokens.length; t += 1) {
    const s = tokenMatchScore(words, norm, tokens[t]);
    if (s === null) return null;
    if (s > maxToken) maxToken = s;
    sumToken += s;
  }

  let base;
  if (norm === qNorm) {
    base = 0;
  } else if (norm.startsWith(`${qNorm} `)) {
    base = 1;
  } else if (maxToken <= 0.25 && norm.startsWith(qNorm)) {
    base = 1.2;
  } else if (maxToken <= 0.25) {
    base = 1.5;
  } else if (maxToken <= 0.5) {
    base = words.length > 0 && words[0].startsWith(tokens[0]) ? 2 : 2.25;
  } else {
    base = 4;
  }

  return base + (sumToken / tokens.length) * 0.1;
}

export function scoreSearchText(text, query) {
  const qNorm = normalizeSearchText(query);
  if (qNorm.length < 2) return null;
  const tokens = qNorm.split(' ').filter(Boolean);
  if (tokens.length === 0) return null;

  const norm = normalizeSearchText(text);
  if (!norm) return null;
  const words = norm.split(' ').filter(Boolean);
  return scoreNormalized(norm, words, qNorm, tokens);
}

function numOrZero(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function buildEntry(row, sourceKey) {
  if (!Array.isArray(row) || row.length < 3) return null;
  const [id, name, kcal, protein, carbs, fat, sugar, salt, fiber] = row;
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
        fiber: numOrZero(fiber),
      },
    },
  };
}

const INDEX = [
  ...(Array.isArray(tmcaRows) ? tmcaRows.map((r) => buildEntry(r, 'tmca')) : []),
  ...(Array.isArray(moroccanRows) ? moroccanRows.map((r) => buildEntry(r, 'ma')) : []),
  ...(Array.isArray(ciqualRows) ? ciqualRows.map((r) => buildEntry(r, 'ciqual')) : []),
  ...(Array.isArray(swissRows) ? swissRows.map((r) => buildEntry(r, 'swiss')) : []),
].filter((item) => item && !item.product.incomplete);

const BY_ID = new Map(INDEX.map((item) => [item.product.barcode, item.product]));
const SOURCE_PENALTY = { tmca: 0, ma: 0.02, ciqual: 0.05, swiss: 0.1 };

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
    ma: Array.isArray(moroccanRows) ? moroccanRows.length : 0,
    ciqual: Array.isArray(ciqualRows) ? ciqualRows.length : 0,
    swiss: Array.isArray(swissRows) ? swissRows.length : 0,
    total: INDEX.length,
  };
}

export function searchOfflineCatalog(query, limit = 15) {
  const qNorm = normalizeSearchText(query);
  if (qNorm.length < 2 || INDEX.length === 0) return [];
  const tokens = qNorm.split(' ').filter(Boolean);
  if (tokens.length === 0) return [];

  const scored = [];
  for (let i = 0; i < INDEX.length; i += 1) {
    const item = INDEX[i];
    const score = scoreNormalized(item.norm, item.words, qNorm, tokens);
    if (score === null) continue;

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
