import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Modal, Pressable, ScrollView, Animated, Easing, Keyboard, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { MEAL_TYPES } from '../../constants/meals';
import { validateQuickAdd, parseNumber } from '../../utils/validation';
import { feedbackError, feedbackSuccess } from '../../utils/feedback';
import { spacing, typography } from '../../theme/tokens';
import FormField from '../FormField';
import PrimaryButton from '../PrimaryButton';
import Segmented from '../Segmented';
import KeyboardDoneBar from '../KeyboardDoneBar';
import Rule from '../Rule';

const OPTIONS = MEAL_TYPES.map((m) => ({ key: m.key, label: m.label === 'Petit-déjeuner' ? 'Petit-déj.' : m.label }));

// Ajout rapide : un aliment sans code-barres (nom, calories, protéines facultatives).
export default function QuickAddModal({ visible, defaultMealType = 'snack', onClose, onSubmit }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const shiftY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS !== 'ios') return undefined;
    if (!visible) {
      shiftY.setValue(0);
      return undefined;
    }
    const animateTo = (toValue, duration) => {
      Animated.timing(shiftY, {
        toValue,
        duration: duration || 250,
        easing: Easing.bezier(0.38, 0.7, 0.125, 1),
        useNativeDriver: true,
      }).start();
    };
    const showSub = Keyboard.addListener('keyboardWillShow', (e) => {
      const kbHeight = e?.endCoordinates?.height ?? 0;
      animateTo(-Math.max(0, kbHeight - insets.bottom), e?.duration);
    });
    const hideSub = Keyboard.addListener('keyboardWillHide', (e) => {
      animateTo(0, e?.duration);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible, insets.bottom, shiftY]);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [mealType, setMealType] = useState(defaultMealType);
  const [errors, setErrors] = useState({});

  const reset = () => {
    setName('');
    setKcal('');
    setProtein('');
    setErrors({});
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    const errs = validateQuickAdd({ name, kcal, protein });
    setErrors(errs);
    if (Object.keys(errs).length > 0) { feedbackError(); return; }
    feedbackSuccess();
    onSubmit({
      name: name.trim(),
      kcal: Math.round(parseNumber(kcal)),
      protein: String(protein).trim() === '' ? 0 : parseNumber(protein),
      mealType,
    });
    reset();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { backgroundColor: colors.background, paddingBottom: spacing.md + insets.bottom, transform: [{ translateY: shiftY }] }]}>
          <View style={styles.header}>
            <Text style={[typography.title, { color: colors.label }]}>Ajout rapide</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer l’ajout rapide" onPress={close} style={styles.iconBtn}>
              <Ionicons name="chevron-down" size={22} color={colors.label} />
            </Pressable>
          </View>
          <Rule weight="thick" style={{ marginBottom: spacing.md }} />
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
          <FormField label="Nom de l’aliment" value={name} onChangeText={setName} placeholder="ex. Pomme, pâtes maison" error={errors.name} />
          <View style={styles.twoCol}>
            <FormField style={styles.col} label="Calories (kcal)" value={kcal} onChangeText={setKcal} keyboardType="number-pad" placeholder="250" error={errors.kcal} />
            <FormField style={styles.col} label="Protéines (g, facultatif)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="0" error={errors.protein} />
          </View>
          <Segmented options={OPTIONS} value={mealType} onChange={setMealType} />
          <PrimaryButton title="Ajouter au journal" onPress={submit} style={{ marginTop: spacing.md }} />
          </ScrollView>
        </Animated.View>
        <KeyboardDoneBar />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  card: { padding: spacing.md, flexShrink: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  twoCol: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
});
