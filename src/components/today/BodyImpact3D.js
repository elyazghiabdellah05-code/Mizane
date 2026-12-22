import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { darkColors, spacing, typography } from '../../theme/tokens';
import Body3DViewer from './body3d/Body3DViewer';

const LAYERS = [
  { key: 'skin', label: 'Peau' },
  { key: 'nerves', label: 'Nerfs' },
  { key: 'muscles', label: 'Muscles' },
  { key: 'organs', label: 'Organes' },
  { key: 'bones', label: 'Os' },
];

export function getZoneColor(ratio, colors, isLimit = false) {
  if (isLimit && ratio > 1.05) return colors.overGoal; // Rouge brique : dépassement
  if (ratio >= 0.85) return colors.primary;            // Vert forêt : objectif atteint
  if (ratio >= 0.45) return colors.accent;             // Orange : en progression
  return colors.hairline;                              // Neutre : apport faible
}

export default function BodyImpact3D({
  totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  goal = { kcal: 2000, protein: 140, carbs: 180, fat: 65 },
  waterCups = 0,
  waterGoalCups = 8,
}) {
  const { colors } = useTheme();
  const [selectedZone, setSelectedZone] = useState('muscles');
  const [simProtein, setSimProtein] = useState(0);
  const [simCups, setSimCups] = useState(0);
  const [focus, setFocus] = useState('corps');
  const [layers, setLayers] = useState({ skin: true, nerves: true, muscles: true, organs: true, bones: true });
  const [no3D, setNo3D] = useState(false);

  const effProtein = (totals.protein || 0) + simProtein;
  const effCups = (waterCups || 0) + simCups;
  const effLiters = effCups * 0.25;
  const goalLiters = waterGoalCups * 0.25;

  const ratios = {
    cerveau: Math.min((totals.carbs || 0) / Math.max(goal.carbs || 1, 1), 1.5),
    muscles: Math.min(effProtein / Math.max(goal.protein || 1, 1), 1.5),
    abdomen: Math.min((totals.kcal || 0) / Math.max(goal.kcal || 1, 1), 1.5),
    reins: Math.min(effCups / Math.max(waterGoalCups || 1, 1), 1.5),
  };

  const zones = {
    cerveau: {
      label: 'Cerveau & Énergie',
      stat: `${Math.round(totals.carbs || 0)} / ${Math.round(goal.carbs || 0)} g glucides`,
      status: ratios.cerveau >= 0.8 ? 'Énergie stable' : 'Modéré',
      tip:
        ratios.cerveau >= 0.8
          ? 'Réserve glycogénique favorable pour la concentration.'
          : 'Privilégiez des glucides complexes si un effort est prévu.',
    },
    muscles: {
      label: 'Muscles & Récupération',
      stat: `${Math.round(effProtein)} / ${Math.round(goal.protein || 0)} g protéines`,
      status: ratios.muscles >= 0.85 ? 'Optimal' : 'En cours',
      tip:
        ratios.muscles >= 0.85
          ? 'Objectif protéique presque atteint : bonne récupération musculaire.'
          : `Il manque environ ${Math.max(0, Math.round((goal.protein || 0) - effProtein))} g de protéines aujourd’hui.`,
    },
    abdomen: {
      label: 'Bilan Énergétique',
      stat: `${Math.round(totals.kcal || 0)} / ${Math.round(goal.kcal || 0)} kcal`,
      status: ratios.abdomen > 1.05 ? 'Dépassement' : 'Dans la cible',
      tip:
        ratios.abdomen > 1.05
          ? `Surplus de ${Math.round((totals.kcal || 0) - (goal.kcal || 0))} kcal sur l’objectif.`
          : `${Math.max(0, Math.round((goal.kcal || 0) - (totals.kcal || 0)))} kcal restantes pour la journée.`,
    },
    reins: {
      label: 'Hydratation',
      stat: `${effLiters.toFixed(2)} / ${goalLiters.toFixed(1)} L (${effCups} v.)`,
      status: ratios.reins >= 0.85 ? 'Bien hydraté' : 'À compléter',
      tip:
        ratios.reins >= 0.85
          ? 'Bonne hydratation cellulaire maintenue.'
          : `Ajoutez ${Math.max(0, waterGoalCups - effCups)} verre(s) d’eau pour atteindre la cible.`,
    },
  };

  const active = zones[selectedZone];
  const activeColor = getZoneColor(ratios[selectedZone], colors, selectedZone === 'abdomen');

  const selectZone = useCallback((key) => {
    Haptics.selectionAsync?.();
    setSelectedZone(key);
    setFocus(key);
  }, []);
  const fail3D = useCallback(() => setNo3D(true), []);

  // Sur le fond sombre de la scène, on utilise les teintes du thème sombre.
  const cerveau = getZoneColor(ratios.cerveau, darkColors);
  const muscles = getZoneColor(ratios.muscles, darkColors);
  const abdomen = getZoneColor(ratios.abdomen, darkColors, true);
  const reins = getZoneColor(ratios.reins, darkColors);
  const viewerState = useMemo(() => {
    // « Apport faible » : gris-bleu au lieu du trait presque invisible.
    const c = (v) => (v === darkColors.hairline ? '#7d8f94' : v);
    return {
      colors: { cerveau: c(cerveau), muscles: c(muscles), abdomen: c(abdomen), reins: c(reins) },
      selected: selectedZone,
      focus,
      layers,
    };
  }, [cerveau, muscles, abdomen, reins, selectedZone, focus, layers]);

  return (
    <View style={[styles.card, { backgroundColor: colors.elevated, borderColor: colors.hairline }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.headline, { color: colors.label }]}>Impact corporel 3D</Text>
          <Text style={[typography.footnote, { color: colors.secondaryLabel }]}>
            Touchez une zone pour voir l’effet des apports du jour
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: activeColor }]}>
          <Text style={[styles.badgeText, { color: colors.onPrimary }]}>{active.status}</Text>
        </View>
      </View>

      {no3D ? (
        <View style={styles.fallback}>
        <Svg width={132} height={220} viewBox="0 0 145 240">
          <Defs>
            <LinearGradient id="bodyShade" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colors.elevated} />
              <Stop offset="1" stopColor={colors.hairline} />
            </LinearGradient>
            <RadialGradient id="glowMuscle" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={getZoneColor(ratios.muscles, colors)} stopOpacity="1" />
              <Stop offset="100%" stopColor={getZoneColor(ratios.muscles, colors)} stopOpacity="0.65" />
            </RadialGradient>
            <RadialGradient id="glowEnergy" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={getZoneColor(ratios.abdomen, colors, true)} stopOpacity="1" />
              <Stop offset="100%" stopColor={getZoneColor(ratios.abdomen, colors, true)} stopOpacity="0.65" />
            </RadialGradient>
          </Defs>

          {/* Ombre portée 3D */}
          <Ellipse cx={72.5} cy={228} rx={34} ry={6} fill={colors.label} opacity={0.14} />

          {/* Silhouette avec relief */}
          <Path
            d="M49,56 C35,61 28,76 26,112 L38,114 L43,84 L47,145 L41,222 L60,222 L68,158 L77,158 L85,222 L104,222 L98,145 L102,84 L107,114 L119,112 C117,76 110,61 96,56 Z"
            fill="url(#bodyShade)"
            stroke={colors.label}
            strokeWidth={1.1}
          />

          {/* Cerveau / Glucides */}
          <Circle
            cx={72.5}
            cy={31}
            r={19}
            fill={getZoneColor(ratios.cerveau, colors)}
            stroke={colors.label}
            strokeWidth={selectedZone === 'cerveau' ? 2.5 : 1}
            onPress={() => selectZone('cerveau')}
          />

          {/* Muscles / Protéines */}
          <Ellipse
            cx={72.5}
            cy={84}
            rx={22}
            ry={16}
            fill="url(#glowMuscle)"
            stroke={colors.label}
            strokeWidth={selectedZone === 'muscles' ? 2.5 : 1}
            onPress={() => selectZone('muscles')}
          />

          {/* Abdomen / Bilan calorique */}
          <Ellipse
            cx={72.5}
            cy={122}
            rx={17.5}
            ry={16}
            fill="url(#glowEnergy)"
            stroke={colors.label}
            strokeWidth={selectedZone === 'abdomen' ? 2.5 : 1}
            onPress={() => selectZone('abdomen')}
          />

          {/* Hydratation / Reins */}
          <Circle
            cx={57}
            cy={138}
            r={7}
            fill={getZoneColor(ratios.reins, colors)}
            stroke={colors.label}
            strokeWidth={selectedZone === 'reins' ? 2.3 : 0.8}
            onPress={() => selectZone('reins')}
          />
          <Circle
            cx={88}
            cy={138}
            r={7}
            fill={getZoneColor(ratios.reins, colors)}
            stroke={colors.label}
            strokeWidth={selectedZone === 'reins' ? 2.3 : 0.8}
            onPress={() => selectZone('reins')}
          />
        </Svg>
        </View>
      ) : (
        <>
          <Body3DViewer state={viewerState} onSelect={selectZone} onError={fail3D} height={460} />
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.xs }]}>
            Glissez pour tourner · touchez un organe
          </Text>
          <View style={styles.chipRow}>
            {[{ key: 'corps', label: 'Corps entier' }, ...LAYERS].map(({ key, label }) => {
              const on = key === 'corps' ? focus === 'corps' : layers[key];
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => (key === 'corps' ? setFocus('corps') : setLayers((l) => ({ ...l, [key]: !l[key] })))}
                  style={[styles.chip, { borderColor: on ? colors.primary : colors.hairline, backgroundColor: colors.background }]}
                >
                  <Text style={[styles.chipText, { textTransform: 'none', color: on ? colors.primary : colors.secondaryLabel }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <View style={styles.contentRow}>

        <View style={styles.panel}>
          <Text style={[typography.headline, { color: colors.primary, fontSize: 15 }]}>{active.label}</Text>
          <Text style={[typography.body, typography.tabular, { color: colors.label, fontWeight: '600', marginTop: 2 }]}>
            {active.stat}
          </Text>
          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: 6 }]}>{active.tip}</Text>

          <View style={styles.chipRow}>
            {Object.keys(zones).map((key) => {
              const selected = selectedZone === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  onPress={() => selectZone(key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.background,
                      borderColor: selected ? colors.primary : colors.hairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.onPrimary : colors.label },
                    ]}
                  >
                    {key}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[typography.footnote, { color: colors.secondaryLabel, marginTop: spacing.sm, fontWeight: '600' }]}>
            Simulation rapide
          </Text>
          <View style={styles.simRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSimProtein((v) => v + 30)}
              style={[styles.simBtn, { borderColor: colors.primary }]}
            >
              <Text style={[styles.simBtnText, { color: colors.primary }]}>+30g Prot.</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setSimCups((v) => v + 2)}
              style={[styles.simBtn, { borderColor: colors.primary }]}
            >
              <Text style={[styles.simBtnText, { color: colors.primary }]}>+0,5L Eau</Text>
            </Pressable>
          </View>

          {(simProtein > 0 || simCups > 0) && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSimProtein(0);
                setSimCups(0);
              }}
            >
              <Text style={[typography.footnote, { color: colors.overGoal, marginTop: 6, textDecorationLine: 'underline' }]}>
                Réinitialiser la simulation
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  panel: {
    flex: 1,
    marginTop: spacing.md,
  },
  fallback: {
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  simRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  simBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  simBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
