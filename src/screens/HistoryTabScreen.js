// Onglet Historique : sélecteur entre l'écran d'origine (HistoryScreen, non modifié)
// et la vue Analytics Chart.js.
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { spacing } from '../theme/tokens';
import Segmented from '../components/Segmented';
import HistoryChartJsView from '../components/history/HistoryChartJsView';
import HistoryScreen from './HistoryScreen';

const VIEWS = [
  { key: 'classic', label: 'Classique' },
  { key: 'analytics', label: ' Advanced' },
];

export default function HistoryTabScreen({ navigation, route }) {
  const { colors } = useTheme();
  const [view, setView] = useState('classic');

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top']}>
      <Segmented
        options={VIEWS}
        value={view}
        onChange={(k) => { Haptics.selectionAsync(); setView(k); }}
        style={styles.toggle}
      />
      {/* La vue classique reste montée pour garder la semaine et les saisies en cours.
          Son propre SafeAreaProvider évite de doubler la marge du haut. */}
      <View style={[styles.root, view !== 'classic' && styles.hidden]}>
        <SafeAreaProvider>
          <HistoryScreen navigation={navigation} route={route} />
        </SafeAreaProvider>
      </View>
      {view === 'analytics' ? <HistoryChartJsView /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hidden: { display: 'none' },
  toggle: { marginHorizontal: spacing.md, marginTop: spacing.sm },
});
