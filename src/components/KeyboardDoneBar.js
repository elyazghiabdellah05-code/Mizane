import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Keyboard, Platform, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

export const KEYBOARD_ACCESSORY_ID = undefined;

// Barre « Terminé » multiplateforme sans InputAccessoryView (déprécié sur React Native récent).
export default function KeyboardDoneBar() {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [bottomOffset, setBottomOffset] = useState(0);
  const anchorRef = useRef(null);

  useEffect(() => {
    const isIOS = Platform.OS === 'ios';
    const showEvent = isIOS ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = isIOS ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e) => {
      const height = e?.endCoordinates?.height ?? 0;
      if (!isIOS) {
        setBottomOffset(0);
        setVisible(height > 0);
        return;
      }
      if (height <= 0) {
        setVisible(false);
        setBottomOffset(0);
        return;
      }
      const screenY = e?.endCoordinates?.screenY;
      if (anchorRef.current && typeof anchorRef.current.measureInWindow === 'function' && Number.isFinite(screenY)) {
        anchorRef.current.measureInWindow((_x, y) => {
          if (Number.isFinite(y) && y > 0) {
            setBottomOffset(Math.max(0, y - screenY));
          } else {
            setBottomOffset(height);
          }
          setVisible(true);
        });
      } else {
        setBottomOffset(height);
        setVisible(true);
      }
    };

    const onHide = () => {
      setVisible(false);
      setBottomOffset(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const barContent = (
    <>
      <Rule weight="hairline" />
      <View style={styles.inner}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le clavier"
          onPress={() => Keyboard.dismiss()}
          style={({ pressed }) => [styles.doneBtn, pressed && styles.pressed]}
        >
          <Text style={[typography.headline, { color: colors.label }]}>Terminé</Text>
        </Pressable>
      </View>
    </>
  );

  if (Platform.OS === 'ios') {
    return (
      <>
        <View ref={anchorRef} collapsable={false} style={styles.anchor} pointerEvents="none" />
        {visible ? (
          <View
            style={[
              styles.bar,
              styles.iosBar,
              { backgroundColor: colors.elevated, bottom: bottomOffset },
            ]}
          >
            {barContent}
          </View>
        ) : null}
      </>
    );
  }

  if (!visible) return null;

  return <View style={[styles.bar, { backgroundColor: colors.elevated }]}>{barContent}</View>;
}

const styles = StyleSheet.create({
  anchor: { height: 0, width: '100%' },
  bar: { width: '100%' },
  iosBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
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
