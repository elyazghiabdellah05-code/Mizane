import React, { useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import { REPORT_PERIODS } from '../../utils/pdfReport';
import Segmented from '../Segmented';
import FormModal from './FormModal';

// Choix de la période, puis création et partage du PDF.
export default function PdfExportModal({ visible, onClose, onExport, mealCount }) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState('7');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    if (loading) return;
    setError('');
    onClose();
  };

  const confirm = async () => {
    setLoading(true);
    setError('');
    const message = await onExport(period);
    setLoading(false);
    if (message) setError(message);
    else onClose();
  };

  return (
    <FormModal
      visible={visible}
      title="Exporter en PDF"
      description={`Le rapport contient votre profil, vos objectifs, votre poids et vos repas par jour. ${mealCount} repas enregistrés au total.`}
      confirmLabel="Créer le PDF"
      onConfirm={confirm}
      onClose={close}
      loading={loading}
    >
      <Segmented
        options={REPORT_PERIODS.map(({ key, label }) => ({ key, label }))}
        value={period}
        onChange={setPeriod}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[typography.footnote, styles.error, { color: colors.overGoal }]}>
          {error}
        </Text>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  error: { marginTop: spacing.md, marginBottom: spacing.md },
});
