import React, { useState } from 'react';
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { comboTotals } from '../../utils/nutrition';
import { spacing, typography } from '../../theme/tokens';
import Rule from '../Rule';

const SCALES = [
  { value: 0.5, label: '½×' },
  { value: 1, label: '1×' },
  { value: 1.5, label: '1,5×' },
  { value: 2, label: '2×' },
];

export default function CombosModal({ visible, combos, onClose, onLog, onRemove }) {
  const { colors } = useTheme();
  const [scale, setScale] = useState(1);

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

          {combos.length > 0 ? (
            <View style={styles.scaleRow}>
              <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>Portions :</Text>
              <View style={styles.chips}>
                {SCALES.map((s) => {
                  const active = scale === s.value;
                  return (
                    <Pressable
                      key={s.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`Portion ${s.label}`}
                      onPress={() => setScale(s.value)}
                      style={[
                        styles.chip,
                        { borderColor: colors.fieldBorder },
                        active && { backgroundColor: colors.primary, borderColor: colors.primary },
                      ]}
                    >
                      <Text style={[typography.footnote, { color: active ? colors.onPrimary : colors.label, fontWeight: '600' }]}>
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <ScrollView style={{ maxHeight: 360 }}>
            {combos.length === 0 && (
              <Text style={[typography.footnote, { color: colors.secondaryLabel, paddingVertical: spacing.md }]}>
                Aucun combo. Ouvrez un repas et touchez « Enregistrer en combo ».
              </Text>
            )}
            {combos.map((c) => {
              const totals = comboTotals(c.items, scale);
              return (
                <View key={c.id}>
                  <View style={styles.row}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Ajouter le combo ${c.name}`}
                      onPress={() => onLog(c, scale)}
                      style={({ pressed }) => [styles.tap, pressed && { opacity: 0.6 }]}
                    >
                      <Text style={[typography.body, { color: colors.label }]} numberOfLines={1}>{c.name}</Text>
                      <Text style={[typography.footnote, typography.tabular, { color: colors.secondaryLabel }]} numberOfLines={1}>
                        {totals.kcal} kcal · P {totals.protein} g · G {totals.carbs} g · L {totals.fat} g
                      </Text>
                      <Text style={[typography.footnote, { color: colors.secondaryLabel }]} numberOfLines={2}>
                        {c.items.map((i) => i.name).join(', ')}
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
              );
            })}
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
  scaleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  chips: { flexDirection: 'row', gap: spacing.xs },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: spacing.sm + 2, minHeight: 32, justifyContent: 'center' },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  tap: { flex: 1, marginRight: spacing.sm },
});
