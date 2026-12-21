import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNutrition } from '../context/NutritionContext';
import { spacing, typography } from '../theme/tokens';
import Rule from './Rule';

export default function OfflineBanner() {
  const { colors } = useTheme();
  const { pendingLookups } = useNutrition();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((net) => {
      setOffline(net.isConnected === false || net.isInternetReachable === false);
    });
    return unsub;
  }, []);

  if (!offline && pendingLookups.length === 0) return null;

  const message = offline
    ? pendingLookups.length > 0
      ? `Hors ligne · ${pendingLookups.length} code${pendingLookups.length === 1 ? '' : 's'}-barres en attente`
      : 'Hors ligne · le journal reste utilisable'
    : `Synchronisation de ${pendingLookups.length} code${pendingLookups.length === 1 ? '' : 's'}-barres…`;

  return (
    <View style={[styles.wrap, { backgroundColor: colors.elevated }]}>
      <View style={styles.row}>
        <Ionicons
          name={offline ? 'cloud-offline-outline' : 'sync-outline'}
          size={15}
          color={colors.secondaryLabel}
        />
        <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>{message}</Text>
      </View>
      <Rule weight="hairline" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
});