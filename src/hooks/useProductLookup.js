import { useEffect, useState, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useNutrition } from '../context/NutritionContext';
import { fetchProductByBarcode } from '../services/openFoodFacts';
import { getOfflineProduct, isOfflineId } from '../data/offlineCatalog';

export function resolveLocalLookup(barcode, products = {}) {
  const clean = String(barcode || '').trim();
  if (!clean) {
    return { clean: '', state: { product: null, status: 'idle', reason: null } };
  }

  const offlineItem = getOfflineProduct(clean);
  if (offlineItem) {
    return {
      clean,
      state: {
        product: offlineItem,
        status: offlineItem.incomplete ? 'error' : 'success',
        reason: offlineItem.incomplete ? 'INCOMPLETE' : null,
      },
    };
  }
  if (isOfflineId(clean)) {
    return { clean, state: { product: null, status: 'error', reason: 'NOT_FOUND' } };
  }

  const cached = products[clean];
  if (cached) {
    return {
      clean,
      state: {
        product: cached,
        status: cached.incomplete ? 'error' : 'success',
        reason: cached.incomplete ? 'INCOMPLETE' : null,
      },
    };
  }

  return { clean, state: null };
}

export async function resolveRemoteLookup(clean, { fetchNetInfo, fetchRemote, cacheProduct, queueLookup }) {
  const net = await fetchNetInfo();
  const offline = net.isConnected === false || net.isInternetReachable === false;
  if (offline) {
    queueLookup(clean);
    return { product: null, status: 'queued', reason: 'NETWORK' };
  }

  const result = await fetchRemote(clean);
  if (result.ok) {
    cacheProduct(result.product);
    return { product: result.product, status: 'success', reason: null };
  }
  if (result.reason === 'INCOMPLETE' && result.product) {
    cacheProduct(result.product);
    return { product: result.product, status: 'error', reason: 'INCOMPLETE' };
  }
  if (result.reason === 'NETWORK') {
    queueLookup(clean);
    return { product: null, status: 'queued', reason: 'NETWORK' };
  }
  return { product: null, status: 'error', reason: result.reason };
}

export function useProductLookup(barcode) {
  const { products, cacheProduct, queueLookup } = useNutrition();
  const [state, setState] = useState({
    product: null,
    status: 'idle',
    reason: null,
  });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const { clean, state: localState } = resolveLocalLookup(barcode, products);
    if (localState) {
      setState(localState);
      return undefined;
    }

    let active = true;
    setState({ product: null, status: 'loading', reason: null });

    (async () => {
      const next = await resolveRemoteLookup(clean, {
        fetchNetInfo: () => NetInfo.fetch(),
        fetchRemote: fetchProductByBarcode,
        cacheProduct: (product) => {
          if (active) cacheProduct(product);
        },
        queueLookup: (code) => {
          queueLookup(code);
        },
      });
      if (active) setState(next);
    })();

    return () => {
      active = false;
    };
  }, [barcode, attempt, products, cacheProduct, queueLookup]);

  return { ...state, retry };
}
