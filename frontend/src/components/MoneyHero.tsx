import { F } from '../theme/fonts';
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle, useAnimatedProps, withTiming, withDelay, withSequence, withRepeat,
  withSpring, Easing, interpolate, Extrapolation, type SharedValue,
} from 'react-native-reanimated';

const APath = Animated.createAnimatedComponent(Path);
const BARS = [0.42, 0.62, 0.5, 0.86];   // final heights (fraction of chart height)
const CYCLE = 6400;                      // one full coin → graph → coin loop

/**
 * A 3D gold rupee coin that pops up and spins, then melts into a set of 3D
 * columns that grow, a trend line drawing across them, then sink back into the coin.
 */
export default function MoneyHero({ size = 170 }: { size?: number }) {
  const p = useSharedValue(0); // 0 → 1 across one cycle
  const intro = useSharedValue(0);

  useEffect(() => {
    intro.value = withSpring(1, { damping: 10, stiffness: 110 });
    p.value = withDelay(900, withRepeat(withTiming(1, { duration: CYCLE, easing: Easing.linear }), -1, false));
  }, []);

  // Timeline (fractions of the cycle):
  // 0.00–0.30 coin spins · 0.30–0.40 coin → bars · 0.40–0.75 bars + line · 0.75–0.88 bars sink · 0.88–1 coin returns
  const coinStyle = useAnimatedStyle(() => {
    const v = p.value;
    const vis = interpolate(v, [0, 0.3, 0.38, 0.88, 0.96, 1], [1, 1, 0, 0, 1, 1], Extrapolation.CLAMP);
    const spin = interpolate(v, [0, 0.3], [0, 360], Extrapolation.CLAMP);
    return {
      opacity: vis,
      transform: [
        { perspective: 600 },
        { translateY: interpolate(v, [0.3, 0.38], [0, 30], Extrapolation.CLAMP) + (1 - intro.value) * 40 },
        { scale: (0.4 + 0.6 * intro.value) * (0.5 + 0.5 * vis) },
        { rotateY: `${spin}deg` },
        { rotateX: '14deg' },
      ],
    };
  });

  const chartStyle = useAnimatedStyle(() => {
    const vis = interpolate(p.value, [0.32, 0.4, 0.82, 0.9], [0, 1, 1, 0], Extrapolation.CLAMP);
    return { opacity: vis, transform: [{ perspective: 600 }, { rotateX: '16deg' }, { rotateY: '-18deg' }] };
  });

  const W = size, H = size * 0.72, barW = size * 0.15, gap = (W - barW * BARS.length) / (BARS.length + 1);
  const pts = BARS.map((h, i) => ({ x: gap + i * (barW + gap) + barW / 2, y: H - h * H - 6 }));
  const line = pts.map((q, i) => `${i ? 'L' : 'M'}${q.x} ${q.y}`).join(' ');
  const LEN = W * 1.4;
  const lineProps = useAnimatedProps(() => ({
    strokeDashoffset: LEN * (1 - interpolate(p.value, [0.55, 0.72], [0, 1], Extrapolation.CLAMP)),
    strokeOpacity: interpolate(p.value, [0.54, 0.56, 0.74, 0.8], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* floor glow */}
      <View style={[styles.floor, { width: size * 0.8, bottom: size * 0.06 }]} />

      {/* 3D coin */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, coinStyle]}>
        <Coin d={size * 0.66} />
      </Animated.View>

      {/* 3D chart */}
      <Animated.View style={[{ position: 'absolute', width: W, height: H, bottom: size * 0.1 }, chartStyle]}>
        {BARS.map((h, i) => (
          <Bar key={i} p={p} index={i} target={h * H} width={barW} left={gap + i * (barW + gap)} />
        ))}
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          <APath d={line} fill="none" stroke="#FFE7A6" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={LEN} animatedProps={lineProps} />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Coin({ d }: { d: number }) {
  return (
    <View style={{ width: d, height: d + 10 }}>
      {/* extruded rim */}
      {[10, 8, 6, 4, 2].map(o => (
        <View key={o} style={[styles.disc, { width: d, height: d, borderRadius: d / 2, top: o, backgroundColor: o > 5 ? '#8A5414' : '#B5782A' }]} />
      ))}
      <LinearGradient colors={['#FFF1C4', '#F4C462', '#C98A2E']} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }}
        style={[styles.disc, styles.center, { width: d, height: d, borderRadius: d / 2 }]}>
        <View style={[styles.inner, { width: d * 0.78, height: d * 0.78, borderRadius: d * 0.39 }]} />
        <Text style={[styles.rupee, { fontSize: d * 0.5, textShadowRadius: 0 }]}>₹</Text>
        <View style={[styles.shine, { width: d * 0.3, height: d * 0.9, left: d * 0.18 }]} />
      </LinearGradient>
    </View>
  );
}

function Bar({ p, index, target, width, left }: { p: SharedValue<number>; index: number; target: number; width: number; left: number }) {
  const st = useAnimatedStyle(() => {
    const start = 0.38 + index * 0.04;
    const grow = interpolate(p.value, [start, start + 0.12, 0.76, 0.86], [0, 1, 1, 0], Extrapolation.CLAMP);
    return { height: Math.max(0, target * grow) };
  });
  const depth = width * 0.32;
  return (
    <Animated.View style={[{ position: 'absolute', bottom: 0, left, width: width + depth }, st]}>
      {/* extrusion: stacked offset copies form the side and top faces */}
      {[5, 4, 3, 2, 1].map(k => (
        <View key={k} style={{ position: 'absolute', left: (depth / 5) * k, top: -(depth / 5) * k, bottom: (depth / 5) * k * 0, width, borderTopLeftRadius: 3, borderTopRightRadius: 3,
          backgroundColor: k === 5 ? '#F3E6FF' : '#4A0C85' }} />
      ))}
      <LinearGradient colors={['#E9D2FF', '#A44DF0', '#6A12C0']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }}
        style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  floor: { position: 'absolute', height: 18, borderRadius: 99, backgroundColor: 'rgba(30,0,60,0.35)' },
  disc: { position: 'absolute', left: 0 },
  inner: { position: 'absolute', borderWidth: 2.5, borderColor: 'rgba(150,90,20,0.45)' },
  rupee: { color: '#8A5414', fontFamily: F.heavy, marginTop: -4 },
  shine: { position: 'absolute', top: '5%', backgroundColor: 'rgba(255,255,255,0.28)', borderRadius: 99, transform: [{ rotate: '20deg' }] },
});
