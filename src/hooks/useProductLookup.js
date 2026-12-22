import { useEffect, useState, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useNutrition } from '../context/NutritionContext';
import { fetchProductByBarcode } from '../services/openFoodFacts';
import { getOfflineProduct, isOfflineId } from '../data/offlineCatalog';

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
    const clean = String(barcode || '').trim();
    if (!clean) {
      setState({ product: null, status: 'idle', reason: null });
      return undefined;
    }

    const offlineItem = getOfflineProduct(clean);
    if (offlineItem) {
      setState({
        product: offlineItem,
        status: offlineItem.incomplete ? 'error' : 'success',
        reason: offlineItem.incomplete ? 'INCOMPLETE' : null,
      });
      return undefined;
    }
    if (isOfflineId(clean)) {
      setState({ product: null, status: 'error', reason: 'NOT_FOUND' });
      return undefined;
    }

    const cached = products[clean];
    if (cached) {
      setState({
        product: cached,
        status: cached.incomplete ? 'error' : 'success',
        reason: cached.incomplete ? 'INCOMPLETE' : null,
      });
      return undefined;
    }

    let active = true;
    setState({ product: null, status: 'loading', reason: null });

    (async () => {
      const net = await NetInfo.fetch();
      const offline = net.isConnected === false || net.isInternetReachable === false;
      if (offline) {
        queueLookup(clean);
        if (active) {
          setState({ product: null, status: 'queued', reason: 'NETWORK' });
        }
        return;
      }

      const result = await fetchProductByBarcode(clean);
      if (!active) return;

      if (result.ok) {
        cacheProduct(result.product);
        setState({ product: result.product, status: 'success', reason: null });
      } else if (result.reason === 'INCOMPLETE' && result.product) {
        cacheProduct(result.product);
        setState({ product: result.product, status: 'error', reason: 'INCOMPLETE' });
      } else if (result.reason === 'NETWORK') {
        queueLookup(clean);
        setState({ product: null, status: 'queued', reason: 'NETWORK' });
      } else {
        setState({ product: null, status: 'error', reason: result.reason });
      }
    })();

    return () => {
      active = false;
    };
  }, [barcode, attempt, products, cacheProduct, queueLookup]);

  return { ...state, retry };
}