import React, { useEffect } from 'react';
import { View, Text, StyleSheet, PanResponder } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { F } from '../theme/fonts';

/** A physical-looking card that idles in 3D and tilts under your finger. */
export default function Card3D({ label, amount, footnote, name, hidden, onToggleHidden }: {
  label: string; amount: string; footnote: string; name: string; hidden?: boolean; onToggleHidden?: () => void;
}) {
  const reduce = useReducedMotion();
  const idle = useSharedValue(0);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sheen = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    idle.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
    sheen.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [reduce]);

  const release = () => { tx.value = withSpring(0, { damping: 9 }); ty.value = withSpring(0, { damping: 9 }); };
  const pan = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => { tx.value = Math.max(-1, Math.min(1, g.dx / 160)); ty.value = Math.max(-1, Math.min(1, g.dy / 120)); },
    onPanResponderRelease: release,
    onPanResponderTerminate: release,
  }), []);

  const card = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateX: `${6 - 10 * idle.value - ty.value * 14}deg` },
      { rotateY: `${-8 + 16 * idle.value + tx.value * 18}deg` },
    ],
  }));
  const light = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(sheen.value + tx.value * 0.3, [0, 1], [-260, 420]) }, { rotate: '25deg' }],
  }));
  const shadow = useAnimatedStyle(() => ({ transform: [{ translateX: -10 + 20 * idle.value + tx.value * 12 }] }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.floorShadow, shadow]} />
        <Animated.View style={[styles.card, card]} {...pan.panHandlers}>
          <LinearGradient colors={['#A43BEF', '#7A0FC4', '#4A0778']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={[styles.ring, { width: 260, height: 260, right: -110, top: -120 }]} />
          <View style={[styles.ring, { width: 180, height: 180, right: -70, top: -80 }]} />
          <Animated.View style={[styles.sheen, light]} pointerEvents="none">
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>

          <View style={styles.top}>
            <Text style={styles.label}>{label}</Text>
            <Ionicons name="wifi" size={20} color="rgba(255,255,255,0.8)" style={{ transform: [{ rotate: '90deg' }] }} />
          </View>
          <View style={styles.amountRow}>
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{amount}</Text>
            {onToggleHidden && (
              <Text onPress={onToggleHidden} style={styles.eye} accessibilityRole="button" accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}>
                <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color="#FFF" />
              </Text>
            )}
          </View>
          <Text style={styles.foot}>{footnote}</Text>
          <View style={styles.bottom}>
            <LinearGradient colors={['#F6E7B8', '#C9A34E']} style={styles.chip}>
              <View style={styles.chipLine} /><View style={[styles.chipLine, { top: 14 }]} />
            </LinearGradient>
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
          </View>
        </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18 },
  floorShadow: { position: 'absolute', left: 50, right: 50, bottom: 6, height: 26, borderRadius: 20, backgroundColor: 'rgba(74,7,120,0.28)' },
  card: { height: 214, borderRadius: 28, padding: 22, overflow: 'hidden', justifyContent: 'space-between' },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)' },
  sheen: { position: 'absolute', top: -120, width: 120, height: 480 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: F.medium },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  amount: { color: '#FFF', fontSize: 40, fontFamily: F.bold, letterSpacing: -1.5, flexShrink: 1 },
  eye: { padding: 4 },
  foot: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontFamily: F.regular, marginTop: -8 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { width: 42, height: 32, borderRadius: 7 },
  chipLine: { position: 'absolute', left: 6, right: 6, top: 9, height: 1, backgroundColor: 'rgba(90,60,10,0.35)' },
  name: { color: '#FFF', fontSize: 15, fontFamily: F.semibold, letterSpacing: 1.5 },
});
