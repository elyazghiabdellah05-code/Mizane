import React from 'react';
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import { sourceDayLabel } from '../../utils/copyMeals';
import Rule from '../Rule';

// Liste des jours récents qui contiennent des repas : un appui copie tout le jour.
export default function CopyDayModal({ visible, days, targetKey, onClose, onPick }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.background }]}>
          <View style={styles.header}>
            <Text style={[typography.title, { color: colors.label }]}>Copier un jour</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="chevron-down" size={22} color={colors.label} />
            </Pressable>
          </View>
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginBottom: spacing.sm }]}>
            Touchez un jour : tous ses repas sont ajoutés à la journée affichée.
          </Text>
          <Rule weight="thick" style={{ marginBottom: spacing.sm }} />
          <ScrollView style={{ maxHeight: 360 }}>
            {days.length === 0 && (
              <Text style={[typography.footnote, { color: colors.secondaryLabel, paddingVertical: spacing.md }]}>
                Aucun repas à copier sur les 14 jours précédents.
              </Text>
            )}
            {days.map((d) => (
              <View key={d.dateKey}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Copier ${sourceDayLabel(d.dateKey, targetKey)}, ${d.count} aliments, ${d.kcal} kilocalories`}
                  onPress={() => onPick(d.dateKey)}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
                >
                  <View style={styles.tap}>
                    <Text style={[typography.body, { color: colors.label }]}>{sourceDayLabel(d.dateKey, targetKey)}</Text>
                    <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]}>
                      {d.count} aliment{d.count === 1 ? '' : 's'} · {d.kcal} kcal
                    </Text>
                  </View>
                  <Ionicons name="copy-outline" size={18} color={colors.primary} />
                </Pressable>
                <Rule weight="hairline" />
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  card: { padding: spacing.md, paddingBottom: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingVertical: spacing.sm },
  tap: { flex: 1, marginRight: spacing.sm },
});
