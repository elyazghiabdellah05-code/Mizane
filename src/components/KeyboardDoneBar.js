import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Keyboard, Platform, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

export const KEYBOARD_ACCESSORY_ID = undefined;

export default function KeyboardDoneBar() {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') return undefined;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setVisible((e?.endCoordinates?.height ?? 1) > 0);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (Platform.OS === 'ios' || !visible) return null;

  return (
    <View style={[styles.bar, { backgroundColor: colors.elevated }]}>
      <Rule weight="hairline" />
      <View style={styles.inner}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le clavier"
          onPress={() => Keyboard.dismiss()}
          style={({ pressed }) => [styles.doneBtn, pressed && styles.pressed]}
        >
          <Text style={[typography.headline, { color: colors.label }]}>{'Termin\u00e9'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: '100%' },
  inner: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
  },
  doneBtn: {
    minHeight: 44,
    minWidth: 64,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});