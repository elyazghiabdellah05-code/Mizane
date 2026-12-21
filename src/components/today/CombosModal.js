import React from 'react';
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { spacing, typography } from '../../theme/tokens';
import Rule from '../Rule';

export default function CombosModal({ visible, combos, onClose, onLog, onRemove }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.background }]}>
          <View style={styles.header}>
            <Text style={[typography.title, { color: colors.label }]}>Combos enregistrés</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer les combos" onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="chevron-down" size={22} color={colors.label} />
            </Pressable>
          </View>
          <Rule weight="thick" style={{ marginBottom: spacing.sm }} />
          <ScrollView style={{ maxHeight: 360 }}>
            {combos.length === 0 && (
              <Text style={[typography.footnote, { color: colors.secondaryLabel, paddingVertical: spacing.md }]}>
                Aucun combo. Ouvrez un repas et touchez « Enregistrer en combo ».
              </Text>
            )}
            {combos.map((c) => (
              <View key={c.id}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ajouter le combo ${c.name}`}
                    onPress={() => onLog(c)}
                    style={({ pressed }) => [styles.tap, pressed && { opacity: 0.6 }]}
                  >
                    <Text style={[typography.body, { color: colors.label }]} numberOfLines={1}>{c.name}</Text>
                    <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]} numberOfLines={2}>
                      {c.totalKcal} kcal · {c.items.map((i) => i.name).join(', ')}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Supprimer le combo ${c.name}`}
                    onPress={() => onRemove(c.id)}
                    style={styles.iconBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.secondaryLabel} />
                  </Pressable>
                </View>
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
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  tap: { flex: 1, marginRight: spacing.sm },
});
