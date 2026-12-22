import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, ScrollView, Keyboard, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { validateBarcode } from '../utils/validation';
import { feedbackError } from '../utils/feedback';
import { spacing, typography } from '../theme/tokens';
import Segmented from '../components/Segmented';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import KeyboardDoneBar from '../components/KeyboardDoneBar';
import CameraPanel from '../components/scan/CameraPanel';
import SearchPanel from '../components/scan/SearchPanel';
import QuickAccessList from '../components/scan/QuickAccessList';

const MODES = [
  { key: 'barcode', label: 'Code-barres' },
  { key: 'search', label: 'Recherche par nom' },
];

export default function ScanScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { granted, denied, request } = useCameraPermission();
  const isFocused = useIsFocused();
  const mealType = route.params?.mealType;

  const [mode, setMode] = useState('barcode');
  const [paused, setPaused] = useState(false);
  const [torch, setTorch] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState(null);

  useEffect(() => {
    if (!isFocused || mode !== 'barcode') setTorch(false);
  }, [isFocused, mode]);

  useFocusEffect(
    useCallback(() => {
      setPaused(false);
    }, [])
  );

  const openProduct = useCallback(
    (code) => {
      const clean = String(code || '').trim();
      Keyboard.dismiss();
      setPaused(true);
      setTorch(false);
      navigation.navigate('ProductDetail', { barcode: clean, mealType });
    },
    [navigation, mealType]
  );

  const onScanned = useCallback(
    ({ data }) => {
      if (paused || !data) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      openProduct(data);
    },
    [paused, openProduct]
  );

  const submitManual = () => {
    const error = validateBarcode(manualCode);
    setManualError(error);
    if (error) { feedbackError(); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    openProduct(manualCode);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS !== 'ios'}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <Text style={[typography.largeTitle, { color: colors.label }]}>Scan</Text>
        <Segmented
          options={MODES}
          value={mode}
          onChange={(k) => {
            Haptics.selectionAsync();
            setMode(k);
          }}
          style={{ marginVertical: spacing.md }}
        />

        {mode === 'barcode' ? (
          <>
            <CameraPanel
              granted={granted}
              denied={denied}
              onRequest={request}
              active={isFocused}
              paused={paused}
              torch={torch}
              onToggleTorch={() => setTorch((v) => !v)}
              onScanned={onScanned}
            />
            <View style={{ marginTop: spacing.md }}>
              <FormField
                label="Ou saisissez le code-barres"
                value={manualCode}
                onChangeText={(t) => {
                  setManualCode(t.replace(/\D/g, ''));
                  if (manualError) setManualError(null);
                }}
                error={manualError}
                placeholder="Ex. : 3017620422003"
                keyboardType="number-pad"
                maxLength={14}
                returnKeyType="search"
                onSubmitEditing={submitManual}
                style={{ marginBottom: spacing.sm }}
              />
              <PrimaryButton title="Rechercher" onPress={submitManual} />
            </View>
            <QuickAccessList onSelect={(p) => openProduct(p.barcode)} />
          </>
        ) : (
          <SearchPanel
            onSelect={(p) => openProduct(p.barcode)}
            onCreate={(initialName) => navigation.navigate('CreateProduct', { mealType, initialName })}
          />
        )}
      </ScrollView>
      <KeyboardDoneBar />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
});
