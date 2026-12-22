import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  Easing,
  PanResponder,
  AccessibilityInfo,
  Alert,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';
import ProductAvatar from './ProductAvatar';

const DELETE_THRESHOLD = -64;
const MAX_SWIPE = -96;

function SwipeableFoodItem({ meal, onEdit, onDelete, onSwipeChange, reduceMotion }) {
  const { colors } = useTheme();
  const translateX = useRef(new Animated.Value(0)).current;
  const rowOpacity = useRef(new Animated.Value(1)).current;
  const rowScale = useRef(new Animated.Value(1)).current;
  const collapse = useRef(new Animated.Value(1)).current;

  const [showBackdrop, setShowBackdrop] = useState(false);
  const [collapsing, setCollapsing] = useState(false);

  const showBackdropRef = useRef(false);
  const activeSwipeRef = useRef(false);
  const crossedThresholdRef = useRef(false);
  const confirmOpenRef = useRef(false);
  const deletingRef = useRef(false);
  const deletedRef = useRef(false);
  const rowWidthRef = useRef(360);
  const rowHeightRef = useRef(53);
  const mountedRef = useRef(true);

  const onDeleteRef = useRef(onDelete);
  onDeleteRef.current = onDelete;
  const onSwipeChangeRef = useRef(onSwipeChange);
  onSwipeChangeRef.current = onSwipeChange;
  const mealRef = useRef(meal);
  mealRef.current = meal;
  const mealIdRef = useRef(meal.id);
  mealIdRef.current = meal.id;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const commitDelete = () => {
    if (deletedRef.current) return;
    deletedRef.current = true;
    onDeleteRef.current?.(mealRef.current);
  };

  const setSwipeActive = (active) => {
    if (activeSwipeRef.current === active) return;
    activeSwipeRef.current = active;
    onSwipeChangeRef.current?.(mealIdRef.current, active);
  };
  const setSwipeActiveRef = useRef(setSwipeActive);
  setSwipeActiveRef.current = setSwipeActive;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (activeSwipeRef.current) {
        activeSwipeRef.current = false;
        onSwipeChangeRef.current?.(mealIdRef.current, false);
      }
      if (deletingRef.current && !deletedRef.current) {
        deletedRef.current = true;
        onDeleteRef.current?.(mealRef.current);
      }
    };
  }, []);

  const resetPosition = () => {
    crossedThresholdRef.current = false;
    if (reduceMotionRef.current) {
      translateX.setValue(0);
      showBackdropRef.current = false;
      if (mountedRef.current) setShowBackdrop(false);
    } else {
      Animated.spring(translateX, {
        toValue: 0,
        bounciness: 4,
        speed: 18,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (
          finished &&
          mountedRef.current &&
          !activeSwipeRef.current &&
          !confirmOpenRef.current &&
          !deletingRef.current
        ) {
          showBackdropRef.current = false;
          setShowBackdrop(false);
        }
      });
    }
  };
  const resetRef = useRef(resetPosition);
  resetRef.current = resetPosition;

  const animateDelete = (fromSwipe = false) => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setSwipeActiveRef.current(false);

    if (reduceMotionRef.current) {
      commitDelete();
      return;
    }

    if (!showBackdropRef.current) {
      showBackdropRef.current = true;
      setShowBackdrop(true);
    }

    const slideDistance = Math.max(rowWidthRef.current + 24, 360);
    const slideDuration = fromSwipe ? 160 : 220;
    const slideEasing = fromSwipe ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic);

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -slideDistance,
        duration: slideDuration,
        easing: slideEasing,
        useNativeDriver: true,
      }),
      Animated.timing(rowOpacity, {
        toValue: 0,
        duration: fromSwipe ? 140 : 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(rowScale, {
        toValue: 0.96,
        duration: slideDuration,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished || !mountedRef.current) {
        commitDelete();
        return;
      }
      setCollapsing(true);
      Animated.timing(collapse, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        commitDelete();
      });
    });
  };
  const animateDeleteRef = useRef(animateDelete);
  animateDeleteRef.current = animateDelete;

  const confirmDelete = (fromSwipe = false) => {
    if (deletingRef.current || confirmOpenRef.current) return;
    confirmOpenRef.current = true;
    setSwipeActiveRef.current(false);

    const currentMeal = mealRef.current;
    const currentNutrients = currentMeal.nutrients || {};
    const detail = `${currentMeal.name} (${currentMeal.grams} g \u00b7 ${currentNutrients.kcal || 0} kcal)`;

    if (fromSwipe) {
      if (!showBackdropRef.current) {
        showBackdropRef.current = true;
        setShowBackdrop(true);
      }
      if (reduceMotionRef.current) {
        translateX.setValue(DELETE_THRESHOLD);
      } else {
        Animated.spring(translateX, {
          toValue: DELETE_THRESHOLD,
          speed: 20,
          bounciness: 0,
          useNativeDriver: true,
        }).start();
      }
    } else {
      Haptics.selectionAsync();
    }

    let settled = false;
    const handleCancel = () => {
      if (settled) return;
      settled = true;
      confirmOpenRef.current = false;
      if (fromSwipe) resetRef.current();
    };
    const handleConfirm = () => {
      if (settled) return;
      settled = true;
      confirmOpenRef.current = false;
      if (!mountedRef.current) return;
      animateDeleteRef.current(fromSwipe);
    };

    if (Platform.OS === 'web') {
      const ok =
        typeof window === 'undefined'
          ? true
          : window.confirm(`Supprimer cet aliment ?\n${detail}`);
      if (ok) handleConfirm();
      else handleCancel();
      return;
    }

    Alert.alert(
      'Supprimer cet aliment ?',
      detail,
      [
        { text: 'Annuler', style: 'cancel', onPress: handleCancel },
        { text: 'Supprimer', style: 'destructive', onPress: handleConfirm },
      ],
      { cancelable: true, onDismiss: handleCancel }
    );
  };
  const confirmDeleteRef = useRef(confirmDelete);
  confirmDeleteRef.current = confirmDelete;

  const shouldCaptureSwipe = (_, g) =>
    !deletingRef.current &&
    !confirmOpenRef.current &&
    g.dx < -8 &&
    Math.abs(g.dx) > Math.abs(g.dy) * 1.2;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: shouldCaptureSwipe,
      onMoveShouldSetPanResponder: shouldCaptureSwipe,
      onPanResponderGrant: () => {
        if (deletingRef.current || confirmOpenRef.current) return;
        translateX.stopAnimation();
        setSwipeActiveRef.current(true);
      },
      onPanResponderMove: (_, g) => {
        if (deletingRef.current || confirmOpenRef.current) return;
        setSwipeActiveRef.current(true);
        const dx = Math.min(0, Math.max(MAX_SWIPE, g.dx));
        if (dx < -4 && !showBackdropRef.current) {
          showBackdropRef.current = true;
          setShowBackdrop(true);
        }
        if (dx < DELETE_THRESHOLD && !crossedThresholdRef.current) {
          crossedThresholdRef.current = true;
          Haptics.selectionAsync();
        } else if (dx > DELETE_THRESHOLD + 4 && crossedThresholdRef.current) {
          crossedThresholdRef.current = false;
        }
        translateX.setValue(dx);
      },
      onPanResponderRelease: (_, g) => {
        if (deletingRef.current || confirmOpenRef.current) return;
        setSwipeActiveRef.current(false);
        if (g.dx < DELETE_THRESHOLD || (g.dx < -36 && g.vx < -0.85)) {
          confirmDeleteRef.current(true);
        } else {
          resetRef.current();
        }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: () => {
        if (deletingRef.current || confirmOpenRef.current) return;
        setSwipeActiveRef.current(false);
        resetRef.current();
      },
      onShouldBlockNativeResponder: () => true,
    })
  ).current;

  const backdropOpacity = translateX.interpolate({
    inputRange: [DELETE_THRESHOLD, -12, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });

  const iconScale = translateX.interpolate({
    inputRange: [MAX_SWIPE, DELETE_THRESHOLD, -24, 0],
    outputRange: [1.2, 1.08, 0.78, 0.55],
    extrapolate: 'clamp',
  });

  const animatedHeight = collapse.interpolate({
    inputRange: [0, 1],
    outputRange: [0, rowHeightRef.current],
  });

  const handleLayout = (e) => {
    if (collapsing || deletingRef.current) return;
    const { width, height } = e.nativeEvent.layout;
    if (width > 0) rowWidthRef.current = width;
    if (height > 0) rowHeightRef.current = height;
  };

  const n = meal.nutrients || {};

  return (
    <Animated.View
      onLayout={handleLayout}
      style={[
        styles.outerWrap,
        collapsing && { height: animatedHeight, opacity: collapse },
      ]}
    >
      <Rule weight="hairline" inset={spacing.md} />
      <View style={styles.swipeWrap}>
        {showBackdrop && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.deleteBackdrop,
              { backgroundColor: colors.label, opacity: backdropOpacity },
            ]}
          >
            <Animated.View style={{ transform: [{ scale: iconScale }] }}>
              <Ionicons name="close" size={20} color={colors.inverseLabel} />
            </Animated.View>
          </Animated.View>
        )}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.foodRow,
            {
              backgroundColor: colors.background,
              opacity: rowOpacity,
              transform: [{ translateX }, { scale: rowScale }],
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (!deletingRef.current && !confirmOpenRef.current && onEdit) onEdit(meal);
            }}
            style={({ pressed }) => [styles.foodTap, pressed && styles.pressed]}
          >
            <ProductAvatar uri={meal.imageUrl} size={36} accessibilityLabel={meal.name} />
            <View style={styles.foodText}>
              <Text style={[typography.footnote, { color: colors.label, fontWeight: '500' }]} numberOfLines={1}>
                {meal.name}
              </Text>
              <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
                {`${meal.grams} g \u00b7 P ${n.protein || 0} \u00b7 G ${n.carbs || 0} \u00b7 L ${n.fat || 0}`}
              </Text>
            </View>
            <Text style={[typography.footnote, typography.tabular, { color: colors.label }]}>
              {`${n.kcal || 0} kcal`}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Supprimer ${meal.name}`}
            onPress={() => confirmDelete(false)}
            hitSlop={4}
            style={({ pressed }) => [styles.deleteIconBtn, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={colors.secondaryLabel} />
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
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
  onSwipeChange,
}) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const totalKcal = meals.reduce((sum, m) => sum + (m.nutrients?.kcal || 0), 0);
  const summary = meals.length > 0 ? meals.map((m) => m.name).join(', ') : 'Rien d\u2019ajout\u00e9';

  const handlePress = () => {
    Haptics.selectionAsync();
    if (meals.length === 0) {
      onAdd();
    } else {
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
              {`${totalKcal} kcal`}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ajouter \u00e0 ${title}`}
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
            <SwipeableFoodItem
              key={meal.id}
              meal={meal}
              onEdit={onEditMeal}
              onDelete={onDeleteMeal}
              onSwipeChange={onSwipeChange}
              reduceMotion={reduceMotion}
            />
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
                {`Ajouter \u00e0 ${title}`}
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
  outerWrap: { overflow: 'hidden' },
  swipeWrap: { overflow: 'hidden', justifyContent: 'center' },
  deleteBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 22,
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
