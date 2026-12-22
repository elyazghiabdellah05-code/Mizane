import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  PanResponder,
  AccessibilityInfo,
  LayoutAnimation,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';
import ProductAvatar from './ProductAvatar';

function SwipeableFoodItem({ meal, onEdit, onDelete, reduceMotion }) {
  const { colors } = useTheme();
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        if (g.dx < 0) translateX.setValue(Math.max(-96, g.dx));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -64) {
          onDelete(meal);
        } else if (reduceMotion) {
          translateX.setValue(0);
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const n = meal.nutrients || {};

  return (
    <View style={styles.swipeWrap}>
      <View style={[styles.deleteBackdrop, { backgroundColor: colors.label }]}>
        <Text style={[typography.footnote, { color: colors.inverseLabel }]}>Supprimer</Text>
      </View>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.foodRow,
          { backgroundColor: colors.background, transform: [{ translateX }] },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => onEdit && onEdit(meal)}
          style={({ pressed }) => [styles.foodTap, pressed && styles.pressed]}
        >
          <ProductAvatar uri={meal.imageUrl} size={36} accessibilityLabel={meal.name} />
          <View style={styles.foodText}>
            <Text style={[typography.footnote, { color: colors.label, fontWeight: '500' }]} numberOfLines={1}>
              {meal.name}
            </Text>
            <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
              {meal.grams} g · P {n.protein || 0} · G {n.carbs || 0} · L {n.fat || 0}
            </Text>
          </View>
          <Text style={[typography.footnote, typography.tabular, { color: colors.label }]}>
            {n.kcal || 0} kcal
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Supprimer ${meal.name}`}
          onPress={() => onDelete(meal)}
          style={({ pressed }) => [styles.deleteIconBtn, pressed && styles.pressed]}
        >
          <Ionicons name="remove" size={18} color={colors.secondaryLabel} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

export default function MealRow({
  title,
  meals = [],
  canCopyYesterday = false,
  onCopyYesterday,
  onSaveCombo,
  onAdd,
  onEditMeal,
  onDeleteMeal,
}) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const totalKcal = meals.reduce((sum, m) => sum + (m.nutrients?.kcal || 0), 0);
  const summary = meals.length > 0 ? meals.map((m) => m.name).join(', ') : 'Rien d’ajouté';

  const handlePress = () => {
    Haptics.selectionAsync();
    if (meals.length === 0) {
      onAdd();
    } else {
      if (!reduceMotion) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setExpanded((v) => !v);
    }
  };

  return (
    <View>
      <Pressable
        accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
        onPress={handlePress}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.main}>
          <Text style={[typography.headline, { color: colors.label }]}>{title}</Text>
          <Text
            style={[typography.footnote, { color: colors.secondaryLabel, marginTop: 2 }]}
            numberOfLines={1}
          >
            {summary}
          </Text>
        </View>
        <View style={styles.rightCluster}>
          {meals.length === 0 && canCopyYesterday && (
            <Pressable
              accessibilityRole="button"
              onPress={(e) => {
                e.stopPropagation?.();
                onCopyYesterday && onCopyYesterday();
              }}
              style={({ pressed }) => [
                styles.copyBtn,
                { borderColor: colors.hairline },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Copier hier</Text>
            </Pressable>
          )}
          {meals.length > 0 && (
            <Text style={[typography.headline, typography.tabular, { color: colors.label }]}>
              {totalKcal} kcal
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ajouter à ${title}`}
            onPress={(e) => {
              e.stopPropagation?.();
              onAdd && onAdd();
            }}
            style={({ pressed }) => [styles.addBtn, { borderColor: colors.primary }, pressed && styles.pressed]}
          >
            <Ionicons name="add" size={14} color={colors.primary} />
            <Text style={[typography.footnote, { color: colors.primary, fontWeight: '600' }]}>Ajouter</Text>
          </Pressable>
          {meals.length > 0 && (
            <Ionicons
              name={expanded ? 'chevron-down' : 'chevron-forward'}
              size={16}
              color={colors.secondaryLabel}
            />
          )}
        </View>
      </Pressable>

      {expanded && meals.length > 0 && (
        <View style={styles.foodList}>
          {meals.map((meal) => (
            <View key={meal.id}>
              <Rule weight="hairline" inset={spacing.md} />
              <SwipeableFoodItem
                meal={meal}
                onEdit={onEditMeal}
                onDelete={onDeleteMeal}
                reduceMotion={reduceMotion}
              />
            </View>
          ))}
          <Rule weight="hairline" inset={spacing.md} />
          <View style={styles.footerActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onAdd}
              style={({ pressed }) => [styles.addMoreRow, pressed && styles.pressed]}
            >
              <Ionicons name="add" size={16} color={colors.secondaryLabel} />
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
                Ajouter à {title}
              </Text>
            </Pressable>
            {onSaveCombo && (
              <Pressable
                accessibilityRole="button"
                onPress={() => onSaveCombo(meals)}
                style={({ pressed }) => [styles.saveComboBtn, pressed && styles.pressed]}
              >
                <Ionicons name="bookmark-outline" size={14} color={colors.secondaryLabel} />
                <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
                  Enregistrer en combo
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  main: { flex: 1 },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  copyBtn: {
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    marginRight: spacing.xs,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderRadius: 6,
    minHeight: 32,
    paddingHorizontal: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  foodList: { paddingBottom: spacing.xs },
  swipeWrap: { overflow: 'hidden', justifyContent: 'center' },
  deleteBackdrop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: spacing.md,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.md,
  },
  foodTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  foodText: { flex: 1 },
  deleteIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.md,
  },
  addMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
  },
  saveComboBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingLeft: spacing.sm,
  },
});