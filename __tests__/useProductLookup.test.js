jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(),
}));
jest.mock('../src/storage/storage', () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'test-user' } }),
}));

import { resolveLocalLookup, resolveRemoteLookup } from '../src/hooks/useProductLookup';

describe('useProductLookup resolvers', () => {
  test('resolveLocalLookup handles empty, offline hit, unknown offline ID, and cached products', () => {
    expect(resolveLocalLookup('').state.status).toBe('idle');

    const harira = resolveLocalLookup('ma:harira');
    expect(harira.state.status).toBe('success');
    expect(harira.state.product.barcode).toBe('ma:harira');

    const missingOffline = resolveLocalLookup('ma:does-not-exist');
    expect(missingOffline.state).toEqual({ product: null, status: 'error', reason: 'NOT_FOUND' });

    const cached = resolveLocalLookup('3017620422003', {
      '3017620422003': { barcode: '3017620422003', name: 'Test', incomplete: false },
    });
    expect(cached.state.status).toBe('success');
    expect(cached.state.product.name).toBe('Test');

    const cachedIncomplete = resolveLocalLookup('999', {
      '999': { barcode: '999', name: 'Incomplet', incomplete: true },
    });
    expect(cachedIncomplete.state.status).toBe('error');
    expect(cachedIncomplete.state.reason).toBe('INCOMPLETE');

    const miss = resolveLocalLookup('1234567890123', {});
    expect(miss.clean).toBe('1234567890123');
    expect(miss.state).toBeNull();
  });

  test('resolveRemoteLookup queues when offline or on NETWORK failure', async () => {
    const queueLookup = jest.fn();
    const cacheProduct = jest.fn();
    const fetchRemote = jest.fn();

    const offlineRes = await resolveRemoteLookup('111111', {
      fetchNetInfo: async () => ({ isConnected: false, isInternetReachable: false }),
      fetchRemote,
      cacheProduct,
      queueLookup,
    });
    expect(offlineRes).toEqual({ product: null, status: 'queued', reason: 'NETWORK' });
    expect(queueLookup).toHaveBeenCalledWith('111111');
    expect(fetchRemote).not.toHaveBeenCalled();

    const netErrRes = await resolveRemoteLookup('222222', {
      fetchNetInfo: async () => ({ isConnected: true, isInternetReachable: true }),
      fetchRemote: async () => ({ ok: false, reason: 'NETWORK' }),
      cacheProduct,
      queueLookup,
    });
    expect(netErrRes).toEqual({ product: null, status: 'queued', reason: 'NETWORK' });
    expect(queueLookup).toHaveBeenCalledWith('222222');
  });

  test('resolveRemoteLookup caches success & incomplete products and forwards NOT_FOUND', async () => {
    const queueLookup = jest.fn();
    const cacheProduct = jest.fn();

    const prod = { barcode: '333333', name: 'Lait', incomplete: false };
    const okRes = await resolveRemoteLookup('333333', {
      fetchNetInfo: async () => ({ isConnected: true, isInternetReachable: true }),
      fetchRemote: async () => ({ ok: true, product: prod }),
      cacheProduct,
      queueLookup,
    });
    expect(okRes).toEqual({ product: prod, status: 'success', reason: null });
    expect(cacheProduct).toHaveBeenCalledWith(prod);

    const incompleteProd = { barcode: '444444', name: 'Sans kcal', incomplete: true };
    const incRes = await resolveRemoteLookup('444444', {
      fetchNetInfo: async () => ({ isConnected: true, isInternetReachable: true }),
      fetchRemote: async () => ({ ok: false, reason: 'INCOMPLETE', product: incompleteProd }),
      cacheProduct,
      queueLookup,
    });
    expect(incRes).toEqual({ product: incompleteProd, status: 'error', reason: 'INCOMPLETE' });
    expect(cacheProduct).toHaveBeenCalledWith(incompleteProd);

    const notFound = await resolveRemoteLookup('555555', {
      fetchNetInfo: async () => ({ isConnected: true, isInternetReachable: true }),
      fetchRemote: async () => ({ ok: false, reason: 'NOT_FOUND' }),
      cacheProduct,
      queueLookup,
    });
    expect(notFound).toEqual({ product: null, status: 'error', reason: 'NOT_FOUND' });
  });
});
