import { useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useNutrition } from '../context/NutritionContext';
import { fetchProductByBarcode } from '../services/openFoodFacts';

// Vide la file d'attente des codes-barres dès que la connexion revient,
// quel que soit l'écran affiché (monté une seule fois dans la navigation).
export function useQueueSync() {
  const { pendingLookups, cacheProduct, queueLookup, clearQueue } = useNutrition();
  const flushingRef = useRef(false);
  const pendingRef = useRef(pendingLookups);
  pendingRef.current = pendingLookups;

  useEffect(() => {
    const flush = async (net) => {
      const online = net.isConnected === true && net.isInternetReachable !== false;
      if (!online || pendingRef.current.length === 0 || flushingRef.current) return;
      flushingRef.current = true;
      try {
        const retryLater = [];
        for (const code of [...pendingRef.current]) {
          const result = await fetchProductByBarcode(code);
          if (result.ok || (result.reason === 'INCOMPLETE' && result.product)) {
            cacheProduct(result.product);
          } else if (result.reason === 'NETWORK' || result.reason === 'TIMEOUT') {
            retryLater.push(code);
          }
        }
        clearQueue();
        retryLater.forEach((code) => queueLookup(code));
      } finally {
        flushingRef.current = false;
      }
    };
    NetInfo.fetch().then(flush);
    return NetInfo.addEventListener(flush);
  }, [cacheProduct, queueLookup, clearQueue]);
}
