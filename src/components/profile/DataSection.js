import React, { useState } from 'react';
import { View, Share, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNutrition } from '../../context/NutritionContext';
import { buildCsv } from './exportCsv';
import { buildBackup, parseBackup } from '../../utils/backup';
import RestoreModal from './RestoreModal';
import { SectionTitle, Row } from './ProfileParts';

export default function DataSection() {
  const nutrition = useNutrition();
  const { meals, products, pendingLookups, loadDemo, clearCache, clearQueue, restoreBackup } = nutrition;
  const [restoreOpen, setRestoreOpen] = useState(false);

  const saveBackup = async () => {
    try {
      await Share.share({ message: buildBackup(nutrition), title: 'Sauvegarde Mizane' });
    } catch {
      Alert.alert('Sauvegarde impossible', 'Le partage a échoué. Réessayez.');
    }
  };

  // Renvoie un message d'erreur (affiché dans la fenêtre) ou rien si la restauration a réussi.
  const submitRestore = (text) => {
    const result = parseBackup(text);
    if (!result.ok) return result.error;
    restoreBackup(result.data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return null;
  };

  const exportCsv = async () => {
    try {
      await Share.share({ message: buildCsv(meals), title: 'Export Mizane' });
    } catch {
      Alert.alert('Export impossible', 'Le partage du fichier a échoué. Réessayez.');
    }
  };

  const confirmDemo = () => {
    Alert.alert(
      'Charger les données de démonstration ?',
      'Vos repas actuels seront remplacés par 7 jours d’exemples.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Remplacer',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            loadDemo();
          },
        },
      ]
    );
  };

  return (
    <View>
      <SectionTitle>Mes données</SectionTitle>
      <Row label="Exporter mon journal (CSV)" value={`${meals.length} repas`} onPress={exportCsv} />
      <Row label="Sauvegarder mes données (JSON)" value={`${meals.length} repas`} onPress={saveBackup} />
      <Row label="Restaurer une sauvegarde" onPress={() => setRestoreOpen(true)} chevron />
      <Row label="Vider le cache des produits" value={`${Object.keys(products).length} en cache`} onPress={clearCache} />
      <Row label="Vider la file d’attente" value={`${pendingLookups.length} en attente`} onPress={clearQueue} />

      <SectionTitle>Démonstration</SectionTitle>
      <Row label="Charger des données de démo" value="7 jours" onPress={confirmDemo} />
      <RestoreModal visible={restoreOpen} onClose={() => setRestoreOpen(false)} onSubmit={submitRestore} />
    </View>
  );
}
