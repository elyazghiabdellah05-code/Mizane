import {
  normalizeSearchText,
  scoreSearchText,
  getSourceKey,
  isOfflineId,
  getOfflineProduct,
  getOfflineCatalogCounts,
  searchOfflineCatalog,
} from '../src/data/offlineCatalog';

describe('offlineCatalog', () => {
  test('normalizeSearchText handles accents, ligatures, apostrophes, yogurt, and tagine variants', () => {
    expect(normalizeSearchText('Œuf de poule, cru')).toBe('oeuf de poule cru');
    expect(normalizeSearchText('Bœuf — filet')).toBe('boeuf filet');
    expect(normalizeSearchText("Lait d'avoine")).toBe('lait d avoine');
    expect(normalizeSearchText('Pâtes complètes, égouttées')).toBe('pates completes egouttees');
    expect(normalizeSearchText('Yogourt nature')).toBe('yaourt nature');
    expect(normalizeSearchText('Yoghurts')).toBe('yaourts');
    expect(normalizeSearchText('Tagine poulet')).toBe('tajine poulet');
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

  test('getSourceKey and isOfflineId recognize tmca, ma, ciqual, and swiss prefixes', () => {
    expect(getSourceKey('tmca:1')).toBe('tmca');
    expect(getSourceKey('ma:harira')).toBe('ma');
    expect(getSourceKey('ciqual:123')).toBe('ciqual');
    expect(getSourceKey('swiss:621')).toBe('swiss');
    expect(getSourceKey('3017620422003')).toBeNull();

    expect(isOfflineId('tmca:1')).toBe(true);
    expect(isOfflineId('ma:harira')).toBe(true);
    expect(isOfflineId('ciqual:123')).toBe(true);
    expect(isOfflineId('swiss:621')).toBe(true);
    expect(isOfflineId('SWISS:621')).toBe(true);
    expect(isOfflineId('3017620422003')).toBe(false);
  });

  test('loads Swiss V7.1 row 621 with fiber and all 55 Moroccan entries', () => {
    const counts = getOfflineCatalogCounts();
    expect(counts.swiss).toBe(1216);
    expect(counts.ma).toBe(55);
    expect(counts.total).toBeGreaterThanOrEqual(1271);

    const apricot = getOfflineProduct('swiss:621');
    expect(apricot).not.toBeNull();
    expect(apricot.nutriments.kcal).toBe(62);
    expect(apricot.nutriments.fiber).toBe(1.4);

    const harira = getOfflineProduct('ma:harira');
    expect(harira).not.toBeNull();
    expect(harira.nutriments.kcal).toBe(68);

    const dates = getOfflineProduct('ma:dattes-medjool');
    expect(dates).not.toBeNull();
    expect(dates.nutriments.kcal).toBe(296);
    expect(dates.nutriments.fiber).toBe(6.7);
  });

  test('matches Darija aliases and spelling variants', () => {
    expect(searchOfflineCatalog('atay')[0].barcode).toMatch(/^ma:the-menthe/);
    expect(searchOfflineCatalog('bsara')[0].barcode).toBe('ma:bissara');
    expect(searchOfflineCatalog('l3dess')[0].barcode).toBe('ma:adess');
    expect(searchOfflineCatalog('mlawi')[0].barcode).toBe('ma:meloui');
    expect(searchOfflineCatalog('tmar')[0].barcode).toBe('ma:dattes-medjool');
    expect(searchOfflineCatalog('belboula').some((p) => p.barcode === 'ma:tchicha')).toBe(true);
    expect(searchOfflineCatalog('tagine poulet')[0].barcode).toBe('ma:tajine-poulet-citron');
  });

  test('filters results by source key', () => {
    const maOnly = searchOfflineCatalog('poulet', 25, { sources: ['tmca', 'ma'] });
    expect(maOnly.length).toBeGreaterThan(0);
    expect(maOnly.every((p) => p.barcode.startsWith('ma:') || p.barcode.startsWith('tmca:'))).toBe(true);

    const genericOnly = searchOfflineCatalog('poulet', 25, { sources: ['ciqual', 'swiss'] });
    expect(genericOnly.length).toBeGreaterThan(0);
    expect(genericOnly.every((p) => p.barcode.startsWith('swiss:') || p.barcode.startsWith('ciqual:'))).toBe(true);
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
