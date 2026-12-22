import {
  normalizeSearchText,
  scoreSearchText,
  isOfflineId,
  getOfflineProduct,
  getOfflineCatalogCounts,
  searchOfflineCatalog,
} from '../src/data/offlineCatalog';

describe('offlineCatalog', () => {
  test('normalizeSearchText handles accents, ligatures, apostrophes, and yogurt variants', () => {
    expect(normalizeSearchText('Œuf de poule, cru')).toBe('oeuf de poule cru');
    expect(normalizeSearchText('Bœuf — filet')).toBe('boeuf filet');
    expect(normalizeSearchText("Lait d'avoine")).toBe('lait d avoine');
    expect(normalizeSearchText('Pâtes complètes, égouttées')).toBe('pates completes egouttees');
    expect(normalizeSearchText('Yogourt nature')).toBe('yaourt nature');
    expect(normalizeSearchText('Yoghurts')).toBe('yaourts');
  });

  test('scoreSearchText ranks exact/prefix first, handles plurals, and blocks short substring noise', () => {
    const exact = scoreSearchText('Poulet', 'poulet');
    const prefix = scoreSearchText('Poulet, blanc, cru', 'poulet');
    const laterWord = scoreSearchText('Tajine de poulet', 'poulet');
    expect(exact).toBeLessThan(prefix);
    expect(prefix).toBeLessThan(laterWord);

    expect(scoreSearchText('Œuf dur', 'oeufs')).not.toBeNull();
    expect(scoreSearchText('Poire', 'pois')).toBeNull();
    expect(scoreSearchText('Volaille', 'ail')).toBeNull();
    expect(scoreSearchText('Lait', 'ail')).toBeNull();
    expect(scoreSearchText('Ail, cru', 'ail')).not.toBeNull();
  });

  test('isOfflineId recognizes tmca, ma, ciqual, and swiss prefixes', () => {
    expect(isOfflineId('tmca:1')).toBe(true);
    expect(isOfflineId('ma:harira')).toBe(true);
    expect(isOfflineId('ciqual:123')).toBe(true);
    expect(isOfflineId('swiss:621')).toBe(true);
    expect(isOfflineId('SWISS:621')).toBe(true);
    expect(isOfflineId('3017620422003')).toBe(false);
  });

  test('loads Swiss V7.1 row 621 with fiber and all 30 Moroccan entries', () => {
    const counts = getOfflineCatalogCounts();
    expect(counts.swiss).toBe(1216);
    expect(counts.ma).toBe(30);
    expect(counts.total).toBeGreaterThanOrEqual(1246);

    const apricot = getOfflineProduct('swiss:621');
    expect(apricot).not.toBeNull();
    expect(apricot.nutriments.kcal).toBe(62);
    expect(apricot.nutriments.fiber).toBe(1.4);

    const harira = getOfflineProduct('ma:harira');
    expect(harira).not.toBeNull();
    expect(harira.nutriments.kcal).toBe(68);
  });

  test('searchOfflineCatalog enforces min query length, limit, and order-insensitive matching', () => {
    expect(searchOfflineCatalog('')).toEqual([]);
    expect(searchOfflineCatalog('a')).toEqual([]);
    expect(searchOfflineCatalog('poulet', 5).length).toBeLessThanOrEqual(5);
    expect(searchOfflineCatalog('harira')[0].barcode).toBe('ma:harira');

    const normal = searchOfflineCatalog('pois chiche');
    const reversed = searchOfflineCatalog('chiche pois');
    if (normal.length > 0) {
      expect(reversed.some((p) => p.barcode === normal[0].barcode)).toBe(true);
    }
  });
});
