import React, { useState } from 'react';
import { View, Share } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useNutrition } from '../../context/NutritionContext';
import { useAuth } from '../../context/AuthContext';
import { buildCsv } from './exportCsv';
import { buildBackup, parseBackup } from '../../utils/backup';
import { buildReportHtml } from '../../utils/pdfReport';
import RestoreModal from './RestoreModal';
import PdfExportModal from './PdfExportModal';
import { SectionTitle, Row } from './ProfileParts';
import { showAlert } from '../../utils/alert';

export default function DataSection() {
  const nutrition = useNutrition();
  const { meals, products, pendingLookups, loadDemo, clearCache, clearQueue, restoreBackup } = nutrition;
  const { user } = useAuth();
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  // Renvoie un message d'erreur (affiché dans la fenêtre) ou rien si le PDF a été partagé.
  const exportPdf = async (period) => {
    try {
      const html = buildReportHtml({
        user,
        goal: nutrition.goal,
        weightGoal: nutrition.weightGoal,
        weightLog: nutrition.weightLog,
        meals,
        period,
      });
      const { uri } = await Print.printToFileAsync({ html });
      if (!(await Sharing.isAvailableAsync())) {
        return 'Le partage de fichiers n’est pas disponible sur cet appareil.';
      }
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Rapport Mizane' });
      return null;
    } catch {
      return 'Impossible de créer le PDF. Réessayez.';
    }
  };

  const saveBackup = async () => {
    try {
      await Share.share({ message: buildBackup(nutrition), title: 'Sauvegarde Mizane' });
    } catch {
      showAlert('Sauvegarde impossible', 'Le partage a échoué. Réessayez.');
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
      showAlert('Export impossible', 'Le partage du fichier a échoué. Réessayez.');
    }
  };

  const confirmDemo = () => {
    showAlert(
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
      <Row label="Exporter en PDF (profil et repas)" value={`${meals.length} repas`} onPress={() => setPdfOpen(true)} />
      <Row label="Sauvegarder mes données (JSON)" value={`${meals.length} repas`} onPress={saveBackup} />
      <Row label="Restaurer une sauvegarde" onPress={() => setRestoreOpen(true)} chevron />
      <Row label="Vider le cache des produits" value={`${Object.keys(products).length} en cache`} onPress={clearCache} />
      <Row label="Vider la file d’attente" value={`${pendingLookups.length} en attente`} onPress={clearQueue} />

      <SectionTitle>Démonstration</SectionTitle>
      <Row label="Charger des données de démo" value="7 jours" onPress={confirmDemo} />
      <PdfExportModal visible={pdfOpen} onClose={() => setPdfOpen(false)} onExport={exportPdf} mealCount={meals.length} />
      <RestoreModal visible={restoreOpen} onClose={() => setRestoreOpen(false)} onSubmit={submitRestore} />
    </View>
  );
}
