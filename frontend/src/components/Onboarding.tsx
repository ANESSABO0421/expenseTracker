import { F } from '../theme/fonts';
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Coin3D from './Coin3D';
import { PressableScale } from './ui';
import { useTheme, brand } from '../theme';

const PAGES = [
  { symbol: '₹', title: 'See where your money goes.', body: 'Log income and expenses and watch your balance update.' },
  { symbol: '✦', title: 'Add it by voice or photo.', body: 'Say what you spent, or scan the bill.' },
  { symbol: '★', title: 'Save toward what matters.', body: 'Set a goal and track your progress.' },
];

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const { c, isDark } = useTheme();
  const p = PAGES[page];
  const last = page === PAGES.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LinearGradient colors={[isDark ? '#2A2556' : '#C3BEFF', c.bg]} style={styles.wash} />
      <SafeAreaView style={styles.fill}>
        <View style={styles.art}>
          <Coin3D size={230} symbol={p.symbol} />
        </View>
        <Animated.View key={page} entering={FadeInDown.duration(350)} style={styles.copy}>
          <Text style={[styles.title, { color: c.text }]}>{p.title}</Text>
          <Text style={[styles.body, { color: c.textSecondary }]}>{p.body}</Text>
        </Animated.View>
        <View style={styles.dots}>
          {PAGES.map((x, i) => (
            <View key={x.title} style={[styles.dot, { backgroundColor: i === page ? brand.primary : c.border }]} />
          ))}
        </View>
        <PressableScale onPress={() => (last ? onDone() : setPage(page + 1))} style={styles.cta} accessibilityRole="button">
          <Text style={styles.ctaText}>{last ? 'Get started' : 'Next'}</Text>
        </PressableScale>
        <PressableScale onPress={onDone} hitSlop={12} style={styles.skip} accessibilityRole="button">
          <Text style={[styles.skipText, { color: c.textSecondary }]}>I already have an account</Text>
        </PressableScale>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', paddingHorizontal: 28 },
  wash: { position: 'absolute', top: 0, left: 0, right: 0, height: '62%' },
  art: { flex: 1, justifyContent: 'center' },
  copy: { alignItems: 'center', minHeight: 140 },
  title: { fontSize: 31, lineHeight: 37, fontFamily: F.bold, textAlign: 'center', letterSpacing: -0.8 },
  body: { fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 12 },
  dots: { flexDirection: 'row', gap: 10, marginVertical: 20 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  cta: { alignSelf: 'stretch', height: 56, borderRadius: 28, backgroundColor: brand.primary, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: '#FFF', fontSize: 17, fontFamily: F.semibold },
  skip: { paddingVertical: 16 },
  skipText: { fontSize: 13.5 },
});
