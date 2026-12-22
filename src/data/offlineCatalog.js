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

// Alias Darija / variantes d'orthographe (n'encombrent pas les noms affichés).
const MA_ALIASES = {
  harira: ['hrira', 'lhrira', 'soupe marocaine'],
  msemen: ['msemmen', 'msmen', 'rghaif', 'rgayef'],
  baghrir: ['bghrir', 'bagrir', 'beghrir', 'crepe mille trous'],
  batbout: ['mkhmar', 'mkhemer', 'matlou3', 'matloua', 'pain poele'],
  harcha: ['7archa', 'galette semoule'],
  khobz: ['khbz', 'khobz dar', 'pain marocain'],
  'khobz-complet': ['khobz zra3', 'pain complet marocain'],
  'khobz-orge': ['khobz ch3ir', 'khobz belboula', 'pain orge'],
  'tajine-poulet-citron': ['djaj', 'tajine djaj', 'poulet citron olive'],
  'tajine-kefta': ['tajine kfta', 'boulettes tomate'],
  'tajine-viande-pruneaux': ['tajine lhem', 'lhem berqouq', 'l7em barkouk', 'viande pruneaux'],
  'tajine-legumes': ['tajine khodra', 'khodra'],
  'couscous-poulet': ['seksou', 'seksu', 'kouskous', 'ksekso'],
  'couscous-tfaya': ['seksou tfaya', 'tfaya', 'kouskous tfaya'],
  rfissa: ['rfisa', 'trid'],
  seffa: ['sffa', 'seffa medfouna'],
  zaalouk: ['zalouk', 'za3louk'],
  taktouka: ['taktoka', 'tektouka'],
  bissara: ['bsara', 'bayssara', 'baysara', 'puree feves'],
  loubia: ['loubya', 'lobia', 'haricots blancs'],
  adess: ['l3dess', 'l3das', '3dess', 'la3dess', 'ades', 'lentilles marocaines'],
  'briouate-poulet-amandes': ['briwat', 'briouat', 'briouates'],
  'briouate-fromage': ['briwat fromage', 'briouat jben'],
  chebakia: ['chbakia', 'chebbakia', 'mkharka'],
  sellou: ['sfouf', 'zmita', 'zamita', 'slou'],
  amlou: ['amlou argan', 'pate amande argan'],
  'the-menthe': ['atay', 'atai', 'berrad', 'atay b na3na3', 'the marocain'],
  'the-menthe-sans-sucre': ['atay sans sucre', 'atay mssous', 'atai sans sucre'],
  'cafe-nous-nous': ['nos nos', 'noss noss', 'nous nous', 'qahwa nos nos'],
  raib: ['rayeb', 'rayb', 'raieb'],
  lben: ['leben', 'lban', 'babeurre'],
  smen: ['sman', 'beurre rance'],
  'pastilla-poulet': ['bastila', 'bestila', 'bstila', 'pastila djaj'],
  'pastilla-poisson': ['bastila hout', 'bestila poisson', 'bstila hout'],
  meloui: ['mlawi', 'mloui', 'melaoui', 'melwi'],
  krachel: ['qrashel', 'qrachel', 'krachle', 'brioche anis'],
  fakkas: ['fekkas', 'fqas', 'fekkass'],
  maakouda: ['ma3kouda', 'makouda', 'galette pomme de terre'],
  'sardines-grillees': ['sardine', 'sardines', 'serdine', 'sardine chermoula'],
  'sardines-frites': ['sardine frite', 'sardines chermoula frites'],
  'tajine-sardines': ['kfta sardine', 'kefta sardine', 'boulettes sardines'],
  'tajine-poisson': ['tajine hout', 'hout'],
  tanjia: ['tanjia marrakchia', 'tanjiya'],
  'brochettes-poulet': ['qotban djaj', 'brochette poulet', 'chich taouk'],
  'brochettes-kefta': ['qotban kefta', 'brochette kefta'],
  'kefta-oeuf-tajine': ['kefta bid', 'tajine kefta oeuf', 'kfta oeuf'],
  'salade-marocaine': ['chlada', 'shlada', 'salade tomate concombre'],
  'carottes-chermoula': ['khizou chermoula', 'khizo', 'carotte cumin'],
  bakoula: ['khoubiza', 'khobiza', 'baqoula'],
  tchicha: ['belboula', 'soupe orge', 'hrira belboula', 'smida ch3ir'],
  herbel: ['berkoukes', 'berkoukch', 'ble au lait'],
  'couscous-semoule': ['smida', 'seksou nature', 'semoule vapeur'],
  'dattes-medjool': ['tmar', 'tmour', 'dattes', 'datte', 'majhoul', 'medjoul'],
  khlii: ['khli3', 'khli', 'khlia'],
  saykouk: ['sikouk', 'saykok', 'seksou lben'],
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
    .replace(/\byog(?:ou|hu|u)rts?\b/g, (m) => (m.endsWith('s') ? 'yaourts' : 'yaourt'))
    .replace(/\btagines?\b/g, (m) => (m.endsWith('s') ? 'tajines' : 'tajine'));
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
  const rawAliases = sourceKey === 'ma' ? MA_ALIASES[String(id)] || [] : [];
  const aliases = rawAliases
    .map((a) => normalizeSearchText(a))
    .filter((a) => a && a !== norm)
    .map((a) => ({ norm: a, words: a.split(' ').filter(Boolean) }));

  return {
    norm,
    words: norm.split(' ').filter(Boolean),
    aliases,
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

export function getSourceKey(barcode) {
  const id = String(barcode || '').trim().toLowerCase();
  const keys = Object.keys(OFFLINE_SOURCES);
  for (let i = 0; i < keys.length; i += 1) {
    if (id.startsWith(OFFLINE_SOURCES[keys[i]].prefix)) return keys[i];
  }
  return null;
}

export function isOfflineId(barcode) {
  return getSourceKey(barcode) !== null;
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

export function searchOfflineCatalog(query, limit = 15, options = {}) {
  const qNorm = normalizeSearchText(query);
  if (qNorm.length < 2 || INDEX.length === 0) return [];
  const tokens = qNorm.split(' ').filter(Boolean);
  if (tokens.length === 0) return [];

  const allowed = Array.isArray(options?.sources) && options.sources.length > 0
    ? new Set(options.sources)
    : null;

  const scored = [];
  for (let i = 0; i < INDEX.length; i += 1) {
    const item = INDEX[i];
    if (allowed && !allowed.has(item.source)) continue;

    let bestScore = scoreNormalized(item.norm, item.words, qNorm, tokens);
    for (let a = 0; a < item.aliases.length; a += 1) {
      const alias = item.aliases[a];
      const s = scoreNormalized(alias.norm, alias.words, qNorm, tokens);
      if (s !== null) {
        const penalized = s + 0.03;
        if (bestScore === null || penalized < bestScore) bestScore = penalized;
      }
    }
    if (bestScore === null) continue;

    const penalty = SOURCE_PENALTY[item.source] ?? 0.2;
    scored.push({
      score: bestScore + penalty,
      len: item.norm.length,
      product: item.product,
    });
  }

  scored.sort((a, b) => (a.score !== b.score ? a.score - b.score : a.len - b.len));
  return scored.slice(0, limit).map((s) => s.product);
}
