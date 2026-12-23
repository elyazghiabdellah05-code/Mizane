import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { spacing, typography } from '../../theme/tokens';
import ProductListRow from './ProductListRow';

// « Favoris & récents » : accès direct aux produits déjà connus (utilisable hors-ligne).
export default function QuickAccessList({ onSelect }) {
  const { colors } = useTheme();
  const { products, favorites } = useNutrition();

  const items = useMemo(() => {
    const valid = Object.values(products).filter((p) => p && !p.incomplete);
    const favSet = new Set(favorites);
    const pinned = favorites.map((b) => products[b]).filter((p) => p && !p.incomplete);
    const others = valid.filter((p) => !favSet.has(p.barcode)).reverse();
    return [...pinned, ...others].slice(0, 6).map((p) => ({ product: p, favorite: favSet.has(p.barcode) }));
  }, [products, favorites]);

  return (
    <View style={styles.wrap}>
      <Text style={[typography.headline, { color: colors.label, marginBottom: spacing.xs }]}>Favoris & récents</Text>
      {items.length === 0 ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
          Retrouvez vos produits déjà scannés, même sans réseau.
        </Text>
      ) : (
        items.map(({ product, favorite }) => (
          <ProductListRow key={product.barcode} product={product} favorite={favorite} onPress={onSelect} />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { marginTop: spacing.lg } });
