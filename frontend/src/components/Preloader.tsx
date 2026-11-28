import { F } from '../theme/fonts';
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, G, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue, useAnimatedProps, useAnimatedStyle, withTiming, withDelay, withSpring,
  withRepeat, withSequence, Easing, runOnJS,
} from 'react-native-reanimated';

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const STAR = 'M50 21 C53.2 46.8 53.2 46.8 79 50 C53.2 53.2 53.2 53.2 50 79 C46.8 53.2 46.8 53.2 21 50 C46.8 46.8 46.8 46.8 50 21Z';
const BACK = 'M84 50 A34 11.5 0 0 0 16 50';
const FRONT = 'M16 50 A34 11.5 0 0 0 84 50';
const HALF = 116; // ≈ half the ellipse perimeter
const TILT = (-22 * Math.PI) / 180;
const MARK = 170;

interface PreloaderProps {
  onFinish: () => void;
  // True once the app has actually finished loading (session restore, fonts, etc).
  ready: boolean;
}

// Opens on the same violet as the native splash, so the hand-off is seamless:
// the S draws itself, the gold dot drops in, the wordmark rises, then a slim
// progress line runs until the app is ready.
export default function Preloader({ onFinish, ready }: PreloaderProps) {
  const draw = useSharedValue(0);
  const dot = useSharedValue(0);
  const orbit = useSharedValue(0);
  const star = useSharedValue(0);
  const word = useSharedValue(0);
  const glow = useSharedValue(0.6);
  const bar = useSharedValue(0);
  const exit = useSharedValue(0);

  useEffect(() => {
    star.value = withSpring(1, { damping: 11, stiffness: 120 });
    draw.value = withDelay(250, withTiming(1, { duration: 900, easing: Easing.bezier(0.65, 0, 0.35, 1) }));
    dot.value = withDelay(1000, withSpring(1, { damping: 9, stiffness: 220 }));
    orbit.value = withDelay(600, withRepeat(withTiming(1, { duration: 4200, easing: Easing.linear }), -1, false));
    word.value = withDelay(1000, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    glow.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(0.6, { duration: 1400 })), -1);
    bar.value = withDelay(1100, withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, false));
    const failsafe = setTimeout(leave, 8000);
    return () => clearTimeout(failsafe);
  }, []);

  const leave = () => {
    exit.value = withDelay(300, withTiming(1, { duration: 520, easing: Easing.in(Easing.cubic) }, done => {
      if (done) runOnJS(onFinish)();
    }));
  };
  useEffect(() => { if (ready) leave(); }, [ready]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: HALF * (1 - draw.value) }));
  const dotProps = useAnimatedProps(() => {
    const t = orbit.value * Math.PI * 2;
    const ex = 34 * Math.cos(t), ey = 11.5 * Math.sin(t);
    return {
      cx: 50 + ex * Math.cos(TILT) - ey * Math.sin(TILT),
      cy: 50 + ex * Math.sin(TILT) + ey * Math.cos(TILT),
      r: 5.2 * dot.value * (0.85 + 0.15 * Math.sin(t)),
      opacity: Math.sin(t) < -0.2 ? 0.35 : 1,
    };
  });
  const starStyle = useAnimatedStyle(() => ({ opacity: star.value, transform: [{ scale: 0.3 + 0.7 * star.value }, { rotate: `${(1 - star.value) * -90}deg` }] }));
  const markStyle = useAnimatedStyle(() => {
    const t = orbit.value * Math.PI * 2;
    return {
      transform: [
        { perspective: 700 },
        { rotateY: `${Math.sin(t) * 28}deg` },
        { rotateX: `${12 + Math.cos(t) * 8}deg` },
        { translateY: Math.sin(t * 2) * 4 },
        { scale: 1 + exit.value * 0.25 },
      ],
    };
  });
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value * (1 - exit.value), transform: [{ scale: 0.9 + glow.value * 0.2 }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.value, transform: [{ translateY: 14 * (1 - word.value) }] }));
  const barStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -60 + bar.value * 180 }] }));
  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, rootStyle]}>
      <StatusBar style="light" />
      <LinearGradient colors={['#A43BEF', '#4A0780']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>

        <Animated.View style={[{ width: MARK, height: MARK }, markStyle]}>
          <Svg width={MARK} height={MARK} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgGrad id="gold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF0C2" /><Stop offset="0.4" stopColor="#F4C462" /><Stop offset="1" stopColor="#B06E22" /></SvgGrad>
              <SvgGrad id="goldB" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#9A5C1A" /><Stop offset="1" stopColor="#D9A24A" /></SvgGrad>
            </Defs>
            <G rotation={-22} origin="50,50">
              <APath d={BACK} fill="none" stroke="url(#goldB)" strokeWidth={5.5} strokeDasharray={HALF} animatedProps={ringProps} />
            </G>
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
            <Svg width={MARK} height={MARK} viewBox="0 0 100 100">
              <Defs>
                <SvgGrad id="silk" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="1" stopColor="#DCC4FF" /></SvgGrad>
              </Defs>
              {[6, 5, 4, 3, 2, 1].map(d => (
                <Path key={d} d={STAR} fill={d > 3 ? '#4A1690' : '#7A3BC4'} transform={`translate(${d * 0.35} ${d * 0.55})`} />
              ))}
              <Path d={STAR} fill="url(#silk)" />
            </Svg>
          </Animated.View>
          <Svg width={MARK} height={MARK} viewBox="0 0 100 100">
            <Defs>
              <SvgGrad id="gold2" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF0C2" /><Stop offset="0.4" stopColor="#F4C462" /><Stop offset="1" stopColor="#B06E22" /></SvgGrad>
            </Defs>
            <G rotation={-22} origin="50,50">
              <APath d={FRONT} fill="none" stroke="url(#gold2)" strokeWidth={5.5} strokeLinecap="round" strokeDasharray={HALF} animatedProps={ringProps} />
            </G>
          </Svg>
        </Animated.View>

        <Animated.Text style={[styles.word, wordStyle]}>Spendova</Animated.Text>
        <Animated.Text style={[styles.tag, wordStyle]}>Know where every rupee goes</Animated.Text>

        <Animated.View style={[styles.track, wordStyle]}>
          <Animated.View style={[styles.bar, barStyle]} />
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
  glow: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.10)', top: '50%', marginTop: -150 },
  word: { alignSelf: 'stretch', textAlign: 'center', color: '#FFF', fontSize: 40, fontFamily: F.heavy, letterSpacing: -1.5, marginTop: 20 },
  tag: { alignSelf: 'stretch', textAlign: 'center', color: 'rgba(255,255,255,0.7)', fontSize: 14, fontFamily: F.regular, marginTop: 6 },
  track: { width: 120, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 40, overflow: 'hidden' },
  bar: { width: 60, height: 3, borderRadius: 2, backgroundColor: '#F5C76A' },
});
