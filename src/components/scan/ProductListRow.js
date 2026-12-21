import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import ProductAvatar from '../ProductAvatar';

// Ligne de produit : photo, nom, marque, kcal / 100 g.
export default function ProductListRow({ product, favorite = false, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}${product.brand ? `, ${product.brand}` : ''}, ${product.nutriments.kcal} kilocalories pour 100 grammes`}
      onPress={() => onPress(product)}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.hairline }, pressed && styles.pressed]}
    >
      <ProductAvatar uri={product.imageUrl} size={44} />
      <View style={styles.body}>
        <Text numberOfLines={1} style={[typography.body, { color: colors.label }]}>
          {favorite ? '★ ' : ''}
          {product.name}
        </Text>
        <Text numberOfLines={1} style={[typography.footnote, { color: colors.secondaryLabel }]}>
          {product.brand ? `${product.brand} · ` : ''}
          {Math.round(product.nutriments.kcal)} kcal / 100 g
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.secondaryLabel} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.sm,
    minHeight: 60,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1 },
  pressed: { opacity: 0.6 },
});
