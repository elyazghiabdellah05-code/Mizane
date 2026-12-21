import { fetchProductByBarcode } from '../src/services/openFoodFacts';

describe('openFoodFacts service', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  test('returns parsed product when found', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        status: 1,
        product: {
          code: '3017620422003',
          product_name: 'Pâte à tartiner',
          brands: 'TestBrand',
          nutriscore_grade: 'e',
          ingredients_text_fr: 'Sucre, huile de palme, noisettes',
          serving_quantity: 15,
          nutriments: {
            'energy-kcal_100g': 539,
            proteins_100g: 6.3,
            carbohydrates_100g: 57.5,
            fat_100g: 30.9,
            sugars_100g: 56.3,
            salt_100g: 0.1,
          },
        },
      }),
    });

    const res = await fetchProductByBarcode('3017620422003');
    expect(res.ok).toBe(true);
    expect(res.product.nutriments.kcal).toBe(539);
    expect(res.product.servingQuantity).toBe(15);
    expect(res.product.nutriScore).toBe('E');
    expect(res.product.ingredients).toBe('Sucre, huile de palme, noisettes');
  });

  test('uses a French default name and null Nutri-Score when missing', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        status: 1,
        product: { code: '22222222', nutriments: { 'energy-kcal_100g': 100 } },
      }),
    });
    const res = await fetchProductByBarcode('22222222');
    expect(res.ok).toBe(true);
    expect(res.product.name).toBe('Produit sans nom');
    expect(res.product.nutriScore).toBeNull();
    expect(res.product.ingredients).toBe('');
    expect(res.product.servingQuantity).toBe(100);
  });

  test('returns NOT_FOUND when API status is 0', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ status: 0 }),
    });
    const res = await fetchProductByBarcode('00000000');
    expect(res).toEqual({ ok: false, reason: 'NOT_FOUND' });
  });

  test('returns TIMEOUT on AbortError', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    global.fetch.mockRejectedValueOnce(abortErr);
    const res = await fetchProductByBarcode('12345678');
    expect(res).toEqual({ ok: false, reason: 'TIMEOUT' });
  });

  test('returns INCOMPLETE when energy-kcal_100g is missing', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        status: 1,
        product: {
          code: '11111111',
          product_name: 'Plain Water',
          nutriments: { proteins_100g: 0 },
        },
      }),
    });
    const res = await fetchProductByBarcode('11111111');
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('INCOMPLETE');
    expect(res.product.incomplete).toBe(true);
  });
});