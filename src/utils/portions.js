import { normalizeSearchText } from '../data/offlineCatalog';

// Portions ménagères pratiques (grammes approximatifs) pour les plats marocains.
const MOROCCAN_PORTIONS = {
  'ma:harira': [
    { label: '1 bol', grams: 300 },
    { label: '½ bol', grams: 150 },
    { label: 'Grand bol', grams: 400 },
  ],
  'ma:msemen': [
    { label: '1 pièce', grams: 90 },
    { label: '2 pièces', grams: 180 },
  ],
  'ma:meloui': [
    { label: '1 pièce', grams: 110 },
    { label: '½ pièce', grams: 55 },
  ],
  'ma:baghrir': [
    { label: '1 pièce', grams: 60 },
    { label: '2 pièces', grams: 120 },
  ],
  'ma:batbout': [
    { label: '1 pièce', grams: 80 },
    { label: '½ pièce', grams: 40 },
  ],
  'ma:harcha': [
    { label: '1 pièce', grams: 100 },
    { label: '½ pièce', grams: 50 },
  ],
  'ma:khobz': [
    { label: '¼ pain', grams: 65 },
    { label: '½ pain', grams: 125 },
    { label: '1 pain', grams: 250 },
  ],
  'ma:khobz-complet': [
    { label: '¼ pain', grams: 65 },
    { label: '½ pain', grams: 125 },
    { label: '1 pain', grams: 250 },
  ],
  'ma:khobz-orge': [
    { label: '¼ pain', grams: 65 },
    { label: '½ pain', grams: 125 },
    { label: '1 pain', grams: 250 },
  ],
  'ma:krachel': [
    { label: '1 pièce', grams: 65 },
    { label: '2 pièces', grams: 130 },
  ],
  'ma:fakkas': [
    { label: '2 tranches', grams: 40 },
    { label: '4 tranches', grams: 80 },
  ],
  'ma:maakouda': [
    { label: '1 pièce', grams: 70 },
    { label: '2 pièces', grams: 140 },
  ],
  'ma:sardines-grillees': [
    { label: '4 sardines', grams: 120 },
    { label: '1 assiette', grams: 200 },
  ],
  'ma:sardines-frites': [
    { label: '4 sardines', grams: 130 },
    { label: '1 assiette', grams: 200 },
  ],
  'ma:tajine-poulet-citron': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:tajine-kefta': [
    { label: '1 assiette', grams: 280 },
    { label: 'Petite', grams: 180 },
  ],
  'ma:kefta-oeuf-tajine': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:tajine-viande-pruneaux': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:tajine-legumes': [
    { label: '1 assiette', grams: 280 },
    { label: 'Petite', grams: 180 },
  ],
  'ma:tajine-sardines': [
    { label: '1 assiette', grams: 280 },
    { label: 'Petite', grams: 180 },
  ],
  'ma:tajine-poisson': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:tanjia': [
    { label: '1 assiette', grams: 250 },
    { label: 'Petite', grams: 160 },
  ],
  'ma:brochettes-poulet': [
    { label: '2 brochettes', grams: 150 },
    { label: '3 brochettes', grams: 225 },
  ],
  'ma:brochettes-kefta': [
    { label: '2 brochettes', grams: 140 },
    { label: '3 brochettes', grams: 210 },
  ],
  'ma:couscous-poulet': [
    { label: '1 assiette', grams: 320 },
    { label: 'Petite', grams: 220 },
  ],
  'ma:couscous-tfaya': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:couscous-semoule': [
    { label: '1 portion', grams: 180 },
    { label: 'Grande', grams: 260 },
  ],
  'ma:rfissa': [
    { label: '1 assiette', grams: 300 },
    { label: 'Petite', grams: 200 },
  ],
  'ma:seffa': [
    { label: '1 assiette', grams: 250 },
    { label: 'Petite', grams: 160 },
  ],
  'ma:zaalouk': [
    { label: '1 portion', grams: 120 },
    { label: '1 c. à s.', grams: 25 },
  ],
  'ma:taktouka': [
    { label: '1 portion', grams: 120 },
    { label: '1 c. à s.', grams: 25 },
  ],
  'ma:salade-marocaine': [
    { label: '1 bol', grams: 150 },
    { label: '1 assiette', grams: 220 },
  ],
  'ma:carottes-chermoula': [
    { label: '1 portion', grams: 120 },
    { label: '1 c. à s.', grams: 25 },
  ],
  'ma:bakoula': [
    { label: '1 portion', grams: 120 },
    { label: '1 c. à s.', grams: 25 },
  ],
  'ma:bissara': [
    { label: '1 bol', grams: 250 },
    { label: '½ bol', grams: 125 },
  ],
  'ma:tchicha': [
    { label: '1 bol', grams: 280 },
    { label: '½ bol', grams: 140 },
  ],
  'ma:herbel': [
    { label: '1 bol', grams: 250 },
    { label: '½ bol', grams: 125 },
  ],
  'ma:loubia': [
    { label: '1 bol', grams: 250 },
    { label: '1 assiette', grams: 320 },
  ],
  'ma:adess': [
    { label: '1 bol', grams: 250 },
    { label: '1 assiette', grams: 320 },
  ],
  'ma:briouate-poulet-amandes': [
    { label: '1 pièce', grams: 45 },
    { label: '2 pièces', grams: 90 },
  ],
  'ma:briouate-fromage': [
    { label: '1 pièce', grams: 40 },
    { label: '2 pièces', grams: 80 },
  ],
  'ma:chebakia': [
    { label: '1 pièce', grams: 30 },
    { label: '2 pièces', grams: 60 },
  ],
  'ma:sellou': [
    { label: '1 c. à s.', grams: 20 },
    { label: '1 bol', grams: 80 },
  ],
  'ma:amlou': [
    { label: '1 c. à c.', grams: 5 },
    { label: '1 c. à s.', grams: 15 },
    { label: '2 c. à s.', grams: 30 },
  ],
  'ma:dattes-medjool': [
    { label: '1 datte', grams: 24 },
    { label: '3 dattes', grams: 72 },
  ],
  'ma:the-menthe': [
    { label: '1 verre', grams: 150 },
    { label: '2 verres', grams: 300 },
  ],
  'ma:the-menthe-sans-sucre': [
    { label: '1 verre', grams: 150 },
    { label: '2 verres', grams: 300 },
  ],
  'ma:cafe-nous-nous': [
    { label: '1 tasse', grams: 180 },
    { label: 'Grande', grams: 250 },
  ],
  'ma:raib': [
    { label: '1 pot', grams: 150 },
    { label: '1 verre', grams: 200 },
  ],
  'ma:lben': [
    { label: '1 verre', grams: 200 },
    { label: 'Grand verre', grams: 300 },
  ],
  'ma:saykouk': [
    { label: '1 verre', grams: 250 },
    { label: 'Grand verre', grams: 350 },
  ],
  'ma:smen': [
    { label: '1 c. à c.', grams: 5 },
    { label: '1 c. à s.', grams: 15 },
  ],
  'ma:khlii': [
    { label: '1 c. à s.', grams: 25 },
    { label: '1 portion', grams: 60 },
  ],
  'ma:pastilla-poulet': [
    { label: '1 part', grams: 180 },
    { label: 'Petite', grams: 120 },
  ],
  'ma:pastilla-poisson': [
    { label: '1 part', grams: 180 },
    { label: 'Petite', grams: 120 },
  ],
};

function matchesWord(words, norm, list) {
  for (let i = 0; i < list.length; i += 1) {
    const term = list[i];
    if (term.includes(' ')) {
      if (norm.includes(term)) return true;
    } else if (words.includes(term)) {
      return true;
    }
  }
  return false;
}

function contextualPresets(product) {
  if (!product) return [];
  if (product.barcode && MOROCCAN_PORTIONS[product.barcode]) {
    return MOROCCAN_PORTIONS[product.barcode];
  }

  const norm = normalizeSearchText(product.name);
  const words = norm.split(' ').filter(Boolean);

  if (matchesWord(words, norm, ['huile', 'beurre', 'miel', 'confiture', 'mayonnaise', 'sauce', 'tahini', 'pate a tartiner'])) {
    return [
      { label: '1 c. à c.', grams: 5 },
      { label: '1 c. à s.', grams: 15 },
      { label: '2 c. à s.', grams: 30 },
    ];
  }
  if (matchesWord(words, norm, ['oeuf', 'oeufs'])) {
    return [
      { label: '1 œuf', grams: 60 },
      { label: '2 œufs', grams: 120 },
    ];
  }
  if (matchesWord(words, norm, ['yaourt', 'yaourts', 'fromage blanc', 'skyr', 'petit suisse'])) {
    return [
      { label: '1 pot', grams: 125 },
      { label: '1 bol', grams: 200 },
    ];
  }
  if (matchesWord(words, norm, ['pain', 'baguette', 'toast', 'biscotte', 'brioche'])) {
    return [
      { label: '1 tranche', grams: 30 },
      { label: '2 tranches', grams: 60 },
    ];
  }
  if (matchesWord(words, norm, ['lait', 'jus', 'eau', 'the', 'cafe', 'boisson', 'soda', 'soupe', 'bouillon'])) {
    return [
      { label: '1 verre', grams: 200 },
      { label: '1 tasse', grams: 250 },
    ];
  }
  if (matchesWord(words, norm, ['banane'])) {
    return [{ label: '1 pièce', grams: 120 }];
  }
  if (matchesWord(words, norm, ['pomme', 'poire', 'orange', 'peche', 'nectarine'])) {
    return [{ label: '1 pièce', grams: 150 }];
  }
  if (matchesWord(words, norm, ['amande', 'amandes', 'noix', 'noisette', 'noisettes', 'pistache', 'cacahuete', 'cacahuetes'])) {
    return [{ label: '1 poignée', grams: 30 }];
  }
  if (matchesWord(words, norm, ['riz', 'pates', 'couscous', 'semoule', 'lentilles', 'pois chiche', 'quinoa'])) {
    return [{ label: '1 portion', grams: 180 }];
  }
  return [];
}

/**
 * Retourne des raccourcis de portion sans doublons de grammage, tries par poids.
 * Combine portions pratiques (bol, piece, verre, c. a s.) et reperes standards.
 */
export function getPortionPresets(product) {
  const byGrams = new Map();
  const named = contextualPresets(product);

  named.forEach(({ label, grams }) => {
    const g = Math.round(Number(grams));
    if (g > 0 && !byGrams.has(g)) {
      byGrams.set(g, { grams: g, label: `${label} · ${g} g` });
    }
  });

  const serving = Math.round(Number(product?.servingQuantity) || 100);
  const defaults = [50, 100, 150, 200, serving];
  defaults.forEach((g) => {
    if (g > 0 && !byGrams.has(g)) {
      byGrams.set(g, { grams: g, label: `${g} g` });
    }
  });

  return Array.from(byGrams.values())
    .sort((a, b) => a.grams - b.grams)
    .slice(0, 6);
}
