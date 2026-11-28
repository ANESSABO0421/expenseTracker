import React from 'react';
import { Pressable, PressableProps, StyleSheet, View, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

export type Tone = 'violet' | 'light' | 'dark' | 'glass' | 'gold';

const TONES: Record<Tone, { face: [string, string]; edge: string; gloss: number }> = {
  violet: { face: ['#B04BFF', '#7212C4'], edge: '#45077A', gloss: 0.32 },
  light: { face: ['#FFFFFF', '#EEE3FB'], edge: '#CDB6EC', gloss: 0.9 },
  dark: { face: ['#3B2E4F', '#261C35'], edge: '#100A18', gloss: 0.1 },
  glass: { face: ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.12)'], edge: 'rgba(30,0,60,0.35)', gloss: 0.25 },
  gold: { face: ['#FFE6A6', '#E3A746'], edge: '#9A6420', gloss: 0.5 },
};

interface Props extends Omit<PressableProps, 'style'> {
  /** Size and shape of the button face: width, height, borderRadius. */
  shape: ViewStyle;
  tone?: Tone;
  depth?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * A raised, physical-feeling button: a gradient face sitting on a darker edge.
 * Pressing pushes the face down onto the edge, like a real key.
 */
export default function Button3D({ shape, tone = 'light', depth = 5, style, contentStyle, children, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const t = TONES[tone];
  const press = useSharedValue(0);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * (depth - 1) }] }));
  const { width, height, borderRadius } = shape;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={e => { press.value = withTiming(1, { duration: 70 }); onPressIn?.(e); }}
      onPressOut={e => { press.value = withSpring(0, { damping: 12, stiffness: 380 }); onPressOut?.(e); }}
      style={[{ width, height: (height as number) + depth }, disabled && { opacity: 0.5 }, style]}
    >
      {/* contact shadow + edge */}
      <View style={[styles.shadow, { width, height, borderRadius, top: depth + 3 }]} />
      <View style={[StyleSheet.absoluteFill, { top: depth, height, borderRadius, backgroundColor: t.edge }]} />
      <Animated.View style={[{ width, height, borderRadius, overflow: 'hidden' }, face]}>
        <LinearGradient colors={t.face} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={[`rgba(255,255,255,${t.gloss})`, 'rgba(255,255,255,0)']}
          style={[styles.gloss, { borderTopLeftRadius: borderRadius, borderTopRightRadius: borderRadius }]}
        />
        <View style={[StyleSheet.absoluteFill, styles.center, contentStyle]}>{children}</View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  gloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%' },
  shadow: { position: 'absolute', left: 0, backgroundColor: 'rgba(40,0,80,0.16)', transform: [{ scaleX: 0.92 }] },
});
