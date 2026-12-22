import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useNutrition } from '../../context/NutritionContext';
import { getOfflineProduct, OFFLINE_SOURCES } from '../../data/offlineCatalog';
import { spacing, typography } from '../../theme/tokens';
import ProductListRow from './ProductListRow';

// « Favoris & récents » : accès direct aux produits connus, y compris les tables hors-ligne.
export default function QuickAccessList({ onSelect, limit = 6 }) {
  const { colors } = useTheme();
  const { products, favorites, meals } = useNutrition();

  const items = useMemo(() => {
    const resolve = (barcode) => products[barcode] || getOfflineProduct(barcode);
    const favSet = new Set(favorites);
    const seen = new Set();
    const out = [];

    favorites.forEach((barcode) => {
      if (seen.has(barcode)) return;
      const p = resolve(barcode);
      if (p && !p.incomplete) {
        seen.add(barcode);
        out.push({ product: p, favorite: true });
      }
    });

    const recentMeals = [...meals].sort((a, b) =>
      String(b.loggedAt || '').localeCompare(String(a.loggedAt || ''))
    );
    recentMeals.forEach((m) => {
      if (!m?.barcode || seen.has(m.barcode)) return;
      const p = resolve(m.barcode);
      if (p && !p.incomplete) {
        seen.add(m.barcode);
        out.push({ product: p, favorite: favSet.has(m.barcode) });
      }
    });

    Object.values(products)
      .reverse()
      .forEach((p) => {
        if (!p || p.incomplete || seen.has(p.barcode)) return;
        seen.add(p.barcode);
        out.push({ product: p, favorite: favSet.has(p.barcode) });
      });

    return out.slice(0, limit);
  }, [products, favorites, meals, limit]);

  const activeAttributions = Object.values(OFFLINE_SOURCES)
    .filter((src) => items.some(({ product }) => String(product.barcode || '').startsWith(src.prefix)))
    .map((src) => src.attribution);

  return (
    <View style={styles.wrap}>
      <Text style={[typography.headline, { color: colors.label, marginBottom: spacing.xs }]}>
        Favoris & récents
      </Text>
      {items.length === 0 ? (
        <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
          Retrouvez vos produits déjà scannés, même sans réseau.
        </Text>
      ) : (
        items.map(({ product, favorite }) => (
          <ProductListRow key={product.barcode} product={product} favorite={favorite} onPress={onSelect} />
        ))
      )}
      {activeAttributions.length > 0 ? (
        <Text style={[typography.footnote, styles.attribution, { color: colors.secondaryLabel }]}>
          {activeAttributions.join(' ')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.lg },
  attribution: { marginTop: spacing.sm },
});
