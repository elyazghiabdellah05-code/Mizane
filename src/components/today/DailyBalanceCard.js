// src/components/today/DailyBalanceCard.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function DailyBalanceCard({ balance, workoutCount }) {
  const statusColor =
    balance.status === 'déficit'
      ? '#78C29F'
      : balance.status === 'surplus'
        ? '#F28B82'
        : '#E8C56E';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Bilan du jour</Text>
        <Text style={[styles.badge, { color: statusColor }]}>
          {balance.status.toUpperCase()}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.label}>Repas</Text>
          <Text style={styles.value}>{balance.consumed} kcal</Text>
        </View>
        <Text style={styles.op}>−</Text>
        <View style={styles.col}>
          <Text style={styles.label}>Exercices ({workoutCount})</Text>
          <Text style={[styles.value, { color: '#78C29F' }]}>
            {balance.burned} kcal
          </Text>
        </View>
        <Text style={styles.op}>=</Text>
        <View style={styles.col}>
          <Text style={styles.label}>Net</Text>
          <Text style={styles.value}>{balance.net} kcal</Text>
        </View>
      </View>

      <Text style={styles.footer}>
        {balance.remaining >= 0
          ? `Il te reste ${balance.remaining} kcal sur ton objectif.`
          : `Tu dépasses ton objectif de ${Math.abs(balance.remaining)} kcal.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#191E1C',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#262E2B',
    marginVertical: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: { color: '#F2F5F4', fontSize: 16, fontWeight: '700' },
  badge: { fontSize: 11, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  col: { alignItems: 'center', flex: 1 },
  op: { color: '#7A8682', fontSize: 18, fontWeight: '700' },
  label: { color: '#9BA6A2', fontSize: 12 },
  value: { color: '#F2F5F4', fontSize: 15, fontWeight: '700', marginTop: 2 },
  footer: { color: '#C5CECB', fontSize: 13, marginTop: 10, textAlign: 'center' },
});