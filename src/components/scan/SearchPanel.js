import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, Keyboard, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { searchProductsByName } from '../../services/openFoodFacts';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import ProductListRow from './ProductListRow';

// Recherche par nom : produits déjà en cache d'abord, puis Open Food Facts.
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

  const run = useCallback(async (raw) => {
    const q = String(raw || '').trim();
    abortRef.current?.abort();
    if (q.length < 2) {
      setSearching(false);
      setError('');
      setResults([]);
      setSearched(false);
      return;
    }
    const local = Object.values(productsRef.current).filter(
      (p) => p && !p.incomplete && p.name.toLowerCase().includes(q.toLowerCase())
    );
    setResults(local);
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    setError('');
    const res = await searchProductsByName(q, controller.signal);
    if (res.reason === 'ABORTED') return;
    setSearching(false);
    setSearched(true);
    if (res.ok) {
      const merged = [...local];
      res.products.forEach((p) => {
        if (!merged.some((m) => m.barcode === p.barcode)) merged.push(p);
      });
      setResults(merged);
    } else {
      setError(
        res.reason === 'TIMEOUT'
          ? 'La recherche a pris trop de temps. Réessayez.'
          : 'Impossible de joindre Open Food Facts. Vérifiez votre connexion.'
      );
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => run(query), 450);
    return () => clearTimeout(timer);
  }, [query, run]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const select = (p) => {
    Keyboard.dismiss();
    cacheProduct(p);
    onSelect(p);
  };

  return (
    <View>
      <FormField
        label="Rechercher un produit"
        value={query}
        onChangeText={setQuery}
        placeholder="Ex. : lait d'avoine"
        returnKeyType="search"
        onSubmitEditing={() => {
          Keyboard.dismiss();
          run(query);
        }}
        autoCorrect={false}
      />
      {searching ? <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} /> : null}
      {error ? (
        <View>
          <Text style={[typography.footnote, { color: colors.overGoal }]}>{error}</Text>
          <PrimaryButton title="Réessayer" variant="outline" onPress={() => run(query)} style={{ marginTop: spacing.sm }} />
        </View>
      ) : null}
      {results.map((p) => (
        <ProductListRow key={p.barcode} product={p} favorite={favorites.includes(p.barcode)} onPress={select} />
      ))}
      {searched && !searching && !error && results.length === 0 ? (
        <View>
          <Text style={[typography.body, { color: colors.secondaryLabel }]}>Aucun produit trouvé pour « {query.trim()} ».</Text>
          <PrimaryButton title="Créer ce produit" variant="outline" onPress={onCreate} style={{ marginTop: spacing.sm }} />
        </View>
      ) : null}
    </View>
  );
}
