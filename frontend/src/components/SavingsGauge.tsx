import { F } from '../theme/fonts';
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useTheme, brand } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const R = 100;
const ARC = `M 16 ${R + 16} A ${R} ${R} 0 0 1 ${R * 2 + 16} ${R + 16}`;
const LEN = Math.PI * R;

export default function SavingsGauge({ percent }: { percent: number }) {
  const { c } = useTheme();
  const value = Math.max(0, Math.min(100, percent));
  const p = useSharedValue(0);
  useEffect(() => { p.value = withTiming(value / 100, { duration: 1100, easing: Easing.out(Easing.cubic) }); }, [value]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: LEN * (1 - p.value) }));

  return (
    <View style={[styles.card, { backgroundColor: c.surface }]} accessible accessibilityLabel={`Savings rate ${value} percent`}>
      <Svg width={232} height={132}>
        <Path d={ARC} stroke={c.surfaceAlt} strokeWidth={18} strokeLinecap="round" fill="none" />
        {value > 0 && (
          <AnimatedPath d={ARC} stroke={brand.primary} strokeWidth={18} strokeLinecap="round" fill="none"
            strokeDasharray={`${LEN} ${LEN}`} animatedProps={props} />
        )}
      </Svg>
      <Text style={[styles.value, { color: c.text }]}>{value}%</Text>
      <Text style={[styles.label, { color: c.textSecondary }]}>of your income saved</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, marginBottom: 14, borderRadius: 28, alignItems: 'center', paddingTop: 22, paddingBottom: 20 },
  value: { fontSize: 44, fontFamily: F.bold, letterSpacing: -1.5, marginTop: -52 },
  label: { fontSize: 14, marginTop: 2 },
});
