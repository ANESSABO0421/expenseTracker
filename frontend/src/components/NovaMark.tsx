import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, G, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedStyle, useAnimatedProps, withTiming, withDelay, withSpring, withRepeat, Easing,
} from 'react-native-reanimated';

const APath = Animated.createAnimatedComponent(Path);
const STAR = 'M50 21 C53.2 46.8 53.2 46.8 79 50 C53.2 53.2 53.2 53.2 50 79 C46.8 53.2 46.8 53.2 21 50 C46.8 46.8 46.8 46.8 50 21Z';
const BACK = 'M84 50 A34 11.5 0 0 0 16 50';
const FRONT = 'M16 50 A34 11.5 0 0 0 84 50';
const HALF = 116;

/** The Spendova nova-orbit mark, extruded and gently tumbling in 3D. */
export default function NovaMark({ size = 160, intro = true }: { size?: number; intro?: boolean }) {
  const star = useSharedValue(intro ? 0 : 1);
  const draw = useSharedValue(intro ? 0 : 1);
  const t = useSharedValue(0);

  useEffect(() => {
    if (intro) {
      star.value = withSpring(1, { damping: 11, stiffness: 120 });
      draw.value = withDelay(250, withTiming(1, { duration: 900, easing: Easing.bezier(0.65, 0, 0.35, 1) }));
    }
    t.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.linear }), -1, false);
  }, []);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: HALF * (1 - draw.value) }));
  const starStyle = useAnimatedStyle(() => ({
    opacity: star.value,
    transform: [{ scale: 0.3 + 0.7 * star.value }, { rotate: `${(1 - star.value) * -90}deg` }],
  }));
  const tumble = useAnimatedStyle(() => {
    const a = t.value * Math.PI * 2;
    return {
      transform: [
        { perspective: 700 },
        { rotateY: `${Math.sin(a) * 28}deg` },
        { rotateX: `${12 + Math.cos(a) * 8}deg` },
        { translateY: Math.sin(a * 2) * 4 },
      ],
    };
  });

  return (
    <Animated.View style={[{ width: size, height: size }, tumble]}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGrad id="nmGoldB" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#9A5C1A" /><Stop offset="1" stopColor="#D9A24A" /></SvgGrad>
        </Defs>
        <G rotation={-22} origin="50,50">
          <APath d={BACK} fill="none" stroke="url(#nmGoldB)" strokeWidth={5.5} strokeDasharray={HALF} animatedProps={ringProps} />
        </G>
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <SvgGrad id="nmSilk" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="1" stopColor="#DCC4FF" /></SvgGrad>
          </Defs>
          {[6, 5, 4, 3, 2, 1].map(d => (
            <Path key={d} d={STAR} fill={d > 3 ? '#4A1690' : '#7A3BC4'} transform={`translate(${d * 0.35} ${d * 0.55})`} />
          ))}
          <Path d={STAR} fill="url(#nmSilk)" />
        </Svg>
      </Animated.View>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <SvgGrad id="nmGold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF0C2" /><Stop offset="0.4" stopColor="#F4C462" /><Stop offset="1" stopColor="#B06E22" /></SvgGrad>
          </Defs>
          <G rotation={-22} origin="50,50">
            <APath d={FRONT} fill="none" stroke="url(#nmGold)" strokeWidth={5.5} strokeLinecap="round" strokeDasharray={HALF} animatedProps={ringProps} />
          </G>
        </Svg>
      </View>
    </Animated.View>
  );
}
