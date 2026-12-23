import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, Pressable, ActivityIndicator, Keyboard, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { searchProductsByName } from '../../services/openFoodFacts';
import { searchUsdaFoods, isUsdaConfigured } from '../../services/usdaFoodData';
import {
  searchOfflineCatalog,
  scoreSearchText,
  getSourceKey,
  isOfflineId,
  OFFLINE_SOURCES,
} from '../../data/offlineCatalog';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import ProductListRow from './ProductListRow';
import QuickAccessList from './QuickAccessList';

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'ma', label: 'Maroc' },
  { key: 'generic', label: 'Génériques' },
  { key: 'brands', label: 'Marques' },
];

const MA_SOURCES = ['tmca', 'ma'];
const GENERIC_SOURCES = ['ciqual', 'swiss'];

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

// Recherche par nom : cache + tables locales (instantané), puis Open Food Facts (+ USDA si configuré).
export default function SearchPanel({ onSelect, onCreate }) {
  const { colors } = useTheme();
  const {
    products,
    favorites,
    recentSearches = [],
    cacheProduct,
    addRecentSearch,
    clearRecentSearches,
  } = useNutrition();
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef(null);
  const productsRef = useRef(products);
  productsRef.current = products;

  const isLocalOnlyFilter = sourceFilter === 'ma' || sourceFilter === 'generic';

  const getLocalResults = useCallback((q, filter) => {
    const cachedScored = [];
    Object.values(productsRef.current).forEach((p) => {
      if (!p || p.incomplete || !p.name) return;
      const srcKey = getSourceKey(p.barcode);
      if (filter === 'ma' && !MA_SOURCES.includes(srcKey)) return;
      if (filter === 'generic' && !GENERIC_SOURCES.includes(srcKey)) return;
      if (filter === 'brands' && srcKey !== null) return;

      const haystack = p.brand ? `${p.name} ${p.brand}` : p.name;
      const score = scoreSearchText(haystack, q);
      if (score === null) return;
      cachedScored.push({ score, len: p.name.length, product: p });
    });
    cachedScored.sort((a, b) => (a.score !== b.score ? a.score - b.score : a.len - b.len));

    const cached = cachedScored.map((item) => item.product);
    if (filter === 'brands') return cached;

    const offline =
      filter === 'ma'
        ? searchOfflineCatalog(q, 25, { sources: MA_SOURCES })
        : filter === 'generic'
          ? searchOfflineCatalog(q, 25, { sources: GENERIC_SOURCES })
          : searchOfflineCatalog(q, 15);
    return mergeUnique(cached, offline);
  }, []);

  const runRemote = useCallback(async (raw, filter = sourceFilter) => {
    const q = String(raw || '').trim();
    abortRef.current?.abort();
    if (q.length < 2) {
      setSearching(false);
      setError('');
      setResults([]);
      setSearched(false);
      return;
    }

    const local = getLocalResults(q, filter);
    setResults(local);

    if (filter === 'ma' || filter === 'generic') {
      setSearching(false);
      setError('');
      setSearched(true);
      return;
    }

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
  }, [getLocalResults, sourceFilter]);

  // Résultats locaux instantanés (cache + tables locales selon le filtre actif)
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
    setResults(getLocalResults(q, sourceFilter));
    if (isLocalOnlyFilter) {
      abortRef.current?.abort();
      setSearching(false);
      setError('');
      setSearched(true);
    }
  }, [query, sourceFilter, isLocalOnlyFilter, getLocalResults]);

  // Recherche réseau espacée (700 ms) pour ménager la limite de 10 req/min/IP
  useEffect(() => {
    const q = String(query || '').trim();
    if (q.length < 2 || isLocalOnlyFilter) return undefined;
    const timer = setTimeout(() => runRemote(q, sourceFilter), 700);
    return () => clearTimeout(timer);
  }, [query, sourceFilter, isLocalOnlyFilter, runRemote]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const select = (p) => {
    Keyboard.dismiss();
    const q = query.trim();
    if (q.length >= 2) addRecentSearch?.(q);
    if (!isOfflineId(p.barcode)) cacheProduct(p);
    onSelect(p);
  };

  const applyRecentSearch = (term) => {
    setQuery(term);
    if (!isLocalOnlyFilter) {
      runRemote(term, sourceFilter);
    }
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
        placeholder="Ex. : harira, atay, poulet, yaourt"
        returnKeyType="search"
        onSubmitEditing={() => {
          Keyboard.dismiss();
          if (trimmed.length >= 2) addRecentSearch?.(trimmed);
          runRemote(query, sourceFilter);
        }}
        autoCorrect={false}
        style={{ marginBottom: spacing.sm }}
      />

      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = sourceFilter === f.key;
          return (
            <Pressable
              key={f.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setSourceFilter(f.key)}
              style={[
                styles.chip,
                { borderColor: colors.fieldBorder },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  typography.footnote,
                  { color: active ? colors.onPrimary : colors.label, fontWeight: active ? '600' : '400' },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {trimmed.length < 2 ? (
        <>
          {recentSearches.length > 0 ? (
            <View style={styles.recentWrap}>
              <View style={styles.recentHeader}>
                <Text style={[typography.footnote, { color: colors.secondaryLabel, fontWeight: '600' }]}>
                  Recherches récentes
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Effacer les recherches récentes"
                  onPress={() => clearRecentSearches?.()}
                  hitSlop={8}
                >
                  <Text style={[typography.footnote, { color: colors.primary }]}>Effacer</Text>
                </Pressable>
              </View>
              <View style={styles.recentChips}>
                {recentSearches.map((term) => (
                  <Pressable
                    key={term}
                    accessibilityRole="button"
                    accessibilityLabel={`Rechercher ${term}`}
                    onPress={() => applyRecentSearch(term)}
                    style={[styles.recentChip, { borderColor: colors.fieldBorder, backgroundColor: colors.field }]}
                  >
                    <Ionicons name="time-outline" size={13} color={colors.secondaryLabel} />
                    <Text style={[typography.footnote, { color: colors.label }]} numberOfLines={1}>
                      {term}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          <QuickAccessList onSelect={select} />
        </>
      ) : null}

      {searching ? <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} /> : null}
      {error ? (
        <View style={{ marginBottom: spacing.xs }}>
          <Text style={[typography.footnote, { color: colors.overGoal }]}>
            {results.length > 0 ? `${error} Résultats hors ligne affichés.` : `${error} Vérifiez votre connexion.`}
          </Text>
          <PrimaryButton title="Réessayer" variant="outline" onPress={() => runRemote(query, sourceFilter)} style={{ marginTop: spacing.sm }} />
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
            {`Aucun produit trouvé pour « ${trimmed} »${sourceFilter !== 'all' ? ' dans ce filtre' : ''}.`}
          </Text>
          {sourceFilter !== 'all' ? (
            <PrimaryButton
              title="Rechercher dans Tous"
              onPress={() => setSourceFilter('all')}
              style={{ marginTop: spacing.sm }}
            />
          ) : null}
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.sm + 4,
    minHeight: 34,
    justifyContent: 'center',
  },
  recentWrap: {
    marginTop: spacing.xs,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.sm + 2,
    minHeight: 32,
  },
  attribution: {
    marginTop: spacing.sm,
  },
});
