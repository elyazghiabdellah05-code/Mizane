import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, AccessibilityInfo, Linking, StyleSheet } from 'react-native';
import { CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import PrimaryButton from '../PrimaryButton';

const BARCODE_SETTINGS = { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] };

// Vue caméra avec cadre de visée, lampe torche et écran d'autorisation.
export default function CameraPanel({ granted, denied, onRequest, active, paused, torch, onToggleTorch, onScanned }) {
  const { colors } = useTheme();
  const scanLineY = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    if (!active || !granted || paused || reduceMotion) {
      scanLineY.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineY, { toValue: 60, duration: 1300, useNativeDriver: true }),
        Animated.timing(scanLineY, { toValue: -60, duration: 1300, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, granted, paused, reduceMotion, scanLineY]);

  if (!granted) {
    return (
      <View style={[styles.frame, styles.permission, { backgroundColor: colors.elevated, borderColor: colors.hairline }]}>
        <Ionicons name="camera-outline" size={32} color={colors.secondaryLabel} />
        <Text style={[typography.headline, { color: colors.label, marginTop: spacing.sm }]}>
          {denied ? 'Accès à la caméra refusé' : 'Accès à la caméra requis'}
        </Text>
        <Text style={[typography.footnote, styles.center, { color: colors.secondaryLabel }]}>
          {denied
            ? 'Autorisez la caméra dans les réglages, ou saisissez le code-barres ci-dessous.'
            : 'Mizane utilise la caméra pour lire les codes-barres des produits.'}
        </Text>
        <PrimaryButton
          title={denied ? 'Ouvrir les réglages' : 'Autoriser la caméra'}
          onPress={denied ? () => Linking.openSettings() : onRequest}
          style={{ marginTop: spacing.md }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.frame, { backgroundColor: '#10231A' }]}>
      {active ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={BARCODE_SETTINGS}
          onBarcodeScanned={paused ? undefined : onScanned}
        />
      ) : null}
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.reticle}>
          {['tl', 'tr', 'bl', 'br'].map((c) => (
            <View key={c} style={[styles.corner, styles[c], { borderColor: '#F4F1E8' }]} />
          ))}
          <Animated.View style={[styles.line, { backgroundColor: '#F4F1E8', transform: [{ translateY: scanLineY }] }]} />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={torch ? 'Éteindre la lampe' : 'Allumer la lampe'}
        onPress={() => {
          Haptics.selectionAsync();
          onToggleTorch();
        }}
        style={styles.torch}
        hitSlop={8}
      >
        <Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color={torch ? '#EE8650' : '#F4F1E8'} />
      </Pressable>
    </View>
  );
}

const CORNER = 26;
const styles = StyleSheet.create({
  frame: { height: 240, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
  permission: { alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  center: { textAlign: 'center', marginTop: spacing.xs },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  reticle: { width: 240, height: 130, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: CORNER, height: CORNER },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 },
  line: { width: '88%', height: 2, opacity: 0.85 },
  torch: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm + 2,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16,35,26,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
