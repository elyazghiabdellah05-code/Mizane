import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, Keyboard, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { searchProductsByName } from '../../services/openFoodFacts';
import { searchUsdaFoods, isUsdaConfigured } from '../../services/usdaFoodData';
import {
  searchOfflineCatalog,
  scoreSearchText,
  isOfflineId,
  OFFLINE_SOURCES,
} from '../../data/offlineCatalog';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import ProductListRow from './ProductListRow';
import QuickAccessList from './QuickAccessList';

function mergeUnique(base, extra) {
  const seen = new Set(base.map((p) => p.barcode));
  const out = [...base];
  extra.forEach((p) => {
    if (p && p.barcode && !seen.has(p.barcode)) {
      seen.add(p.barcode);
      out.push(p);
    }
  });
  return out;
}

// Recherche par nom : cache + tables locales (instantane), puis Open Food Facts (+ USDA si configure).
export default function SearchPanel({ onSelect, onCreate }) {
  const { colors } = useTheme();
  const { products, favorites, cacheProduct } = useNutrition();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef(null);
  const productsRef = useRef(products);
  productsRef.current = products;

  const getLocalResults = useCallback((q) => {
    const cachedScored = [];
    Object.values(productsRef.current).forEach((p) => {
      if (!p || p.incomplete || !p.name) return;
      const haystack = p.brand ? `${p.name} ${p.brand}` : p.name;
      const score = scoreSearchText(haystack, q);
      if (score === null) return;
      cachedScored.push({ score, len: p.name.length, product: p });
    });
    cachedScored.sort((a, b) => (a.score !== b.score ? a.score - b.score : a.len - b.len));

    const cached = cachedScored.map((item) => item.product);
    const offline = searchOfflineCatalog(q, 15);
    return mergeUnique(cached, offline);
  }, []);

  const runRemote = useCallback(async (raw) => {
    const q = String(raw || '').trim();
    abortRef.current?.abort();
    if (q.length < 2) {
      setSearching(false);
      setError('');
      setResults([]);
      setSearched(false);
      return;
    }

    const local = getLocalResults(q);
    setResults(local);

    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    setError('');

    const res = await searchProductsByName(q, controller.signal);
    if (res.reason === 'ABORTED') return;

    let merged = local;
    let remoteError = '';
    if (res.ok) {
      merged = mergeUnique(merged, res.products);
    } else {
      remoteError =
        res.reason === 'TIMEOUT'
          ? 'La recherche en ligne a pris trop de temps.'
          : 'Impossible de joindre Open Food Facts.';
    }

    if (isUsdaConfigured() && (!res.ok || res.products.length === 0)) {
      const usdaRes = await searchUsdaFoods(q, controller.signal);
      if (usdaRes.reason === 'ABORTED') return;
      if (usdaRes.ok && usdaRes.products.length > 0) {
        merged = mergeUnique(merged, usdaRes.products);
        remoteError = '';
      }
    }

    setSearching(false);
    setSearched(true);
    setResults(merged);
    setError(remoteError);
  }, [getLocalResults]);

  // Resultats locaux instantanes (cache + TMCA / Cuisine marocaine / CIQUAL / OSAV)
  useEffect(() => {
    const q = String(query || '').trim();
    if (q.length < 2) {
      abortRef.current?.abort();
      setResults([]);
      setError('');
      setSearching(false);
      setSearched(false);
      return;
    }
    setResults(getLocalResults(q));
  }, [query, getLocalResults]);

  // Recherche reseau espacee (700 ms) pour menager la limite de 10 req/min/IP
  useEffect(() => {
    const q = String(query || '').trim();
    if (q.length < 2) return undefined;
    const timer = setTimeout(() => runRemote(q), 700);
    return () => clearTimeout(timer);
  }, [query, runRemote]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const select = (p) => {
    Keyboard.dismiss();
    if (!isOfflineId(p.barcode)) cacheProduct(p);
    onSelect(p);
  };

  const trimmed = query.trim();
  const activeAttributions = Object.values(OFFLINE_SOURCES)
    .filter((src) => results.some((p) => String(p.barcode || '').startsWith(src.prefix)))
    .map((src) => src.attribution);

  return (
    <View>
      <FormField
        label="Rechercher un produit"
        value={query}
        onChangeText={setQuery}
        placeholder="Ex. : harira, poulet, yaourt"
        returnKeyType="search"
        onSubmitEditing={() => {
          Keyboard.dismiss();
          runRemote(query);
        }}
        autoCorrect={false}
      />
      {trimmed.length < 2 ? <QuickAccessList onSelect={select} /> : null}
      {searching ? <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} /> : null}
      {error ? (
        <View style={{ marginBottom: spacing.xs }}>
          <Text style={[typography.footnote, { color: colors.overGoal }]}>
            {results.length > 0 ? `${error} Résultats hors ligne affichés.` : `${error} Vérifiez votre connexion.`}
          </Text>
          <PrimaryButton title="Réessayer" variant="outline" onPress={() => runRemote(query)} style={{ marginTop: spacing.sm }} />
        </View>
      ) : null}
      {results.map((p) => (
        <ProductListRow key={p.barcode} product={p} favorite={favorites.includes(p.barcode)} onPress={select} />
      ))}
      {activeAttributions.length > 0 ? (
        <Text style={[typography.footnote, styles.attribution, { color: colors.secondaryLabel }]}>
          {activeAttributions.join(' ')}
        </Text>
      ) : null}
      {searched && !searching && !error && results.length === 0 ? (
        <View>
          <Text style={[typography.body, { color: colors.secondaryLabel }]}>
            {`Aucun produit trouvé pour « ${trimmed} ».`}
          </Text>
          <PrimaryButton
            title="Créer ce produit"
            variant="outline"
            onPress={() => onCreate?.(trimmed)}
            style={{ marginTop: spacing.sm }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  attribution: {
    marginTop: spacing.sm,
  },
});
