import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors } from '../theme/tokens';
import { get, set } from '../storage/storage';

import { KEYS } from '../storage/keys';
const THEME_KEY = KEYS.theme;
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState('system');

  useEffect(() => {
    let active = true;
    get(THEME_KEY, 'system').then((saved) => {
      if (active && (saved === 'system' || saved === 'light' || saved === 'dark')) {
        setModeState(saved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((nextMode) => {
    if (nextMode !== 'system' && nextMode !== 'light' && nextMode !== 'dark') return;
    setModeState(nextMode);
    set(THEME_KEY, nextMode);
  }, []);

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const value = useMemo(
    () => ({
      colors: isDark ? darkColors : lightColors,
      isDark,
      mode,
      setMode,
    }),
    [isDark, mode, setMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}