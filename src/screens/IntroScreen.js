import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, Image, Pressable, useWindowDimensions, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { spacing, typography } from '../theme/tokens';
import PrimaryButton from '../components/PrimaryButton';

const PAGES = [
  {
    key: 'welcome',
    icon: null,
    title: 'Bienvenue sur Mizane',
    text: 'Votre balance nutritionnelle au quotidien : suivez ce que vous mangez simplement, sans compte en ligne.',
  },
  {
    key: 'scan',
    icon: 'scan-outline',
    title: 'Scannez, c’est ajouté',
    text: 'Scannez le code-barres d’un produit pour voir ses valeurs nutritionnelles et l’ajouter à votre journal en quelques secondes.',
  },
  {
    key: 'offline',
    icon: 'cloud-offline-outline',
    title: 'Même sans réseau',
    text: 'Retrouvez vos produits déjà scannés, même sans réseau. Votre journal reste utilisable hors-ligne.',
  },
];

export default function IntroScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { completeIntro } = useAuth();
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);
  const [page, setPage] = useState(0);
  const replay = Boolean(route?.params?.replay);
  const last = page === PAGES.length - 1;

  const finish = () => {
    if (replay) navigation.goBack();
    else completeIntro();
  };

  const goTo = (index) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setPage(index);
  };

  const onScrollEnd = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    if (index !== page) setPage(index);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        {!last ? (
          <Pressable accessibilityRole="button" onPress={finish} hitSlop={10} style={styles.skip}>
            <Text style={[typography.body, { color: colors.secondaryLabel }]}>Passer</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pager}
      >
        {PAGES.map((p) => (
          <View key={p.key} style={[styles.page, { width }]}>
            {p.icon ? (
              <View style={[styles.iconWrap, { borderColor: colors.primary }]}>
                <Ionicons name={p.icon} size={56} color={colors.primary} />
              </View>
            ) : (
              <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityLabel="Logo Mizane" />
            )}
            <Text style={[typography.largeTitle, styles.title, { color: colors.label }]}>{p.title}</Text>
            <Text style={[typography.body, styles.text, { color: colors.secondaryLabel }]}>{p.text}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots} accessibilityLabel={`Page ${page + 1} sur ${PAGES.length}`}>
        {PAGES.map((p, i) => (
          <View
            key={p.key}
            style={[styles.dot, { backgroundColor: i === page ? colors.primary : colors.hairline }]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          title={last ? 'Commencer' : 'Suivant'}
          onPress={last ? finish : () => goTo(page + 1)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { height: 44, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: spacing.md },
  skip: { minHeight: 44, justifyContent: 'center' },
  pager: { flex: 1 },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  logo: { width: 140, height: 140, borderRadius: 28, marginBottom: spacing.xl },
  iconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: { textAlign: 'center', marginBottom: spacing.md },
  text: { textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginVertical: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
});
