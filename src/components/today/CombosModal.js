import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Modal,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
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

export default function CombosModal({ visible, combos, onClose, onLog, onRename, onRemove }) {
  const { colors } = useTheme();
  const [scale, setScale] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');

  useEffect(() => {
    if (!visible) {
      setEditingId(null);
      setDraftName('');
    }
  }, [visible]);

  const startRename = (combo) => {
    setEditingId(combo.id);
    setDraftName(combo.name || '');
  };

  const cancelRename = () => {
    setEditingId(null);
    setDraftName('');
  };

  const submitRename = () => {
    const clean = draftName.trim();
    if (editingId && clean && onRename) {
      onRename(editingId, clean);
    }
    setEditingId(null);
    setDraftName('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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

          <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
            {combos.length === 0 && (
              <Text style={[typography.footnote, { color: colors.secondaryLabel, paddingVertical: spacing.md }]}>
                Aucun combo. Ouvrez un repas et touchez « Enregistrer en combo ».
              </Text>
            )}
            {combos.map((c) => {
              const totals = comboTotals(c.items, scale);
              const isEditing = editingId === c.id;
              return (
                <View key={c.id}>
                  <View style={styles.row}>
                    {isEditing ? (
                      <>
                        <TextInput
                          value={draftName}
                          onChangeText={setDraftName}
                          autoFocus
                          maxLength={80}
                          returnKeyType="done"
                          onSubmitEditing={submitRename}
                          accessibilityLabel="Nouveau nom du combo"
                          placeholderTextColor={colors.secondaryLabel}
                          style={[
                            typography.body,
                            styles.renameInput,
                            {
                              color: colors.label,
                              backgroundColor: colors.field,
                              borderColor: colors.primary,
                            },
                          ]}
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Enregistrer le nom du combo"
                          onPress={submitRename}
                          style={styles.iconBtn}
                        >
                          <Ionicons name="checkmark" size={22} color={colors.primary} />
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Annuler le renommage"
                          onPress={cancelRename}
                          style={styles.iconBtn}
                        >
                          <Ionicons name="close" size={20} color={colors.secondaryLabel} />
                        </Pressable>
                      </>
                    ) : (
                      <>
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
                        {onRename ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Renommer le combo ${c.name}`}
                            onPress={() => startRename(c)}
                            style={styles.iconBtn}
                          >
                            <Ionicons name="create-outline" size={18} color={colors.secondaryLabel} />
                          </Pressable>
                        ) : null}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Supprimer le combo ${c.name}`}
                          onPress={() => onRemove(c.id)}
                          style={styles.iconBtn}
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.secondaryLabel} />
                        </Pressable>
                      </>
                    )}
                  </View>
                  <Rule weight="hairline" />
                </View>
              );
            })}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
  iconBtn: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  tap: { flex: 1, marginRight: spacing.xs },
  renameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    marginRight: spacing.xs,
    minHeight: 40,
  },
});
