import React, { useRef, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

export default function ProductAvatar({ uri, size = 44, accessibilityLabel }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  const showImage = Boolean(uri && !failed);

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderColor: colors.hairline,
          backgroundColor: colors.elevated,
        },
      ]}
    >
      {showImage ? (
        <Animated.Image
          source={{ uri }}
          accessibilityLabel={accessibilityLabel || 'Photo du produit'}
          onLoad={() => {
            Animated.timing(opacity, {
              toValue: 1,
              duration: 220,
              useNativeDriver: true,
            }).start();
          }}
          onError={() => setFailed(true)}
          style={[styles.img, { opacity }]}
          resizeMode="cover"
        />
      ) : (
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="4" width="18" height="16" rx="2" stroke={colors.secondaryLabel} strokeWidth="1.5" />
          <Path d="M7 9h10M7 13h6" stroke={colors.secondaryLabel} strokeWidth="1.5" strokeLinecap="round" />
          <Circle cx="16.5" cy="14.5" r="1.5" fill={colors.secondaryLabel} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  img: {
    width: '100%',
    height: '100%',
  },
});