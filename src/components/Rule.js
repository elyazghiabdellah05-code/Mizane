import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const WEIGHTS = {
  thick: 4,
  regular: 1,
  hairline: 0.5,
};

export default function Rule({ weight = 'regular', inset = 0, style }) {
  const { colors } = useTheme();
  const height = WEIGHTS[weight] ?? WEIGHTS.regular;
  const backgroundColor = weight === 'hairline' ? colors.hairline : colors.rule;

  return (
    <View
      accessible={false}
      style={[
        {
          height,
          backgroundColor,
          marginHorizontal: inset,
        },
        style,
      ]}
    />
  );
}