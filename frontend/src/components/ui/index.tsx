import { F } from '../../theme/fonts';
import React, { useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, StyleProp, ViewStyle, TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSpring, withSequence, Easing, FadeInDown,
} from 'react-native-reanimated';
import PressableScale from './PressableScale';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import Coin3D from '../Coin3D';
import { useTheme, brand, radius, shadow } from '../../theme';
import { categoryMeta } from '../../theme/categories';
import { formatCurrency } from '../../utils/formatCurrency';
import type { Transaction } from '../../store/useStore';

export { PressableScale };

type IconName = keyof typeof Ionicons.glyphMap;

// ── Card ───────────────────────────────────────────────────────────────────
export function Card({ children, style, padded = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeInDown.duration(420).springify().damping(16)}
      style={[{ backgroundColor: c.surface, borderRadius: 28, padding: padded ? 20 : 0, borderWidth: 1, borderColor: c.border }, style]}>
      {children}
    </Animated.View>
  );
}

// ── Icon button (round, used in headers) ───────────────────────────────────
export function IconButton({
  icon, onPress, color, size = 20, style, badge, tint,
}: { icon: IconName; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle>; badge?: boolean; tint?: string }) {
  const { c } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={8}
      style={[styles.iconBtn, { backgroundColor: tint ?? c.surface, borderWidth: 1, borderColor: c.border }, style]}
    >
      <Ionicons name={icon} size={size} color={color ?? c.text} />
      {badge && <View style={[styles.badge, { borderColor: tint ?? c.surface }]} />}
    </PressableScale>
  );
}

// ── Buttons ────────────────────────────────────────────────────────────────
export function PrimaryButton({
  title, onPress, loading, disabled, icon, colors, style, trailing,
}: {
  title: string; onPress?: () => void; loading?: boolean; disabled?: boolean; icon?: IconName;
  colors?: readonly [string, string, ...string[]]; style?: StyleProp<ViewStyle>; trailing?: React.ReactNode;
}) {
  return (
    <PressableScale onPress={onPress} disabled={disabled || loading} style={[{ borderRadius: radius.md }, style]} scaleTo={0.97}>
      <LinearGradient
        colors={colors ?? [brand.primary, brand.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.primaryBtn}
      >
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={19} color="#FFF" />}
            <Text style={styles.primaryBtnText}>{title}</Text>
            {trailing}
          </>
        )}
      </LinearGradient>
    </PressableScale>
  );
}

export function GhostButton({ title, onPress, icon, color, style }: { title: string; onPress?: () => void; icon?: IconName; color?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const tint = color ?? c.text;
  return (
    <PressableScale onPress={onPress} style={[styles.ghostBtn, { backgroundColor: c.surfaceAlt }, style]}>
      {icon && <Ionicons name={icon} size={18} color={tint} />}
      <Text style={[styles.ghostBtnText, { color: tint }]}>{title}</Text>
    </PressableScale>
  );
}

// ── Chip ───────────────────────────────────────────────────────────────────
export function Chip({
  label, active, onPress, icon, activeColor,
}: { label: string; active?: boolean; onPress?: () => void; icon?: IconName; activeColor?: string }) {
  const { c } = useTheme();
  const bg = active ? (activeColor ?? c.text) : c.surface;
  const fg = active ? (activeColor ? '#FFF' : c.bg) : c.textSecondary;
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.chip, { backgroundColor: bg, borderColor: active ? bg : c.border }]}
    >
      {icon && <Ionicons name={icon} size={14} color={fg} />}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </PressableScale>
  );
}

// ── Segmented control ──────────────────────────────────────────────────────
export function Segmented<T extends string>({
  options, value, onChange, style,
}: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const [w, setW] = React.useState(0);
  const idx = Math.max(0, options.findIndex(o => o.key === value));
  const seg = w > 0 ? (w - 8) / options.length : 0;
  const x = useSharedValue(0);
  const stretch = useSharedValue(1);
  useEffect(() => {
    x.value = withSpring(idx * seg, { damping: 18, stiffness: 190, mass: 0.8 });
    stretch.value = withSequence(withTiming(1.12, { duration: 110 }), withSpring(1, { damping: 14, stiffness: 220 }));
  }, [idx, seg]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scaleX: stretch.value }] }));
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={[styles.segmented, { backgroundColor: c.surfaceAlt }, style]}>
      {seg > 0 && (
        <Animated.View pointerEvents="none" style={[styles.segPill, { width: seg }, pill]}>
          <LinearGradient colors={['#9A2BE6', '#6A0BB3']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
      {options.map((o, i) => (
        <Pressable key={o.key} onPress={() => onChange(o.key)} style={styles.segment} accessibilityRole="tab" accessibilityState={{ selected: i === idx }}>
          <Text style={[styles.segmentText, { color: i === idx ? '#FFF' : c.textSecondary }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ── Section header ─────────────────────────────────────────────────────────
export function SectionHeader({
  title, subtitle, action, onAction, style,
}: { title: string; subtitle?: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.sectionSub, { color: c.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {action ? (
        <PressableScale onPress={onAction} hitSlop={10} style={styles.sectionAction}>
          <Text style={[styles.sectionActionText, { color: brand.primary }]}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={brand.primary} />
        </PressableScale>
      ) : null}
    </View>
  );
}

// ── Screen title (large, left aligned) ─────────────────────────────────────
export function ScreenTitle({ title, subtitle, right, coin }: { title: string; subtitle?: string; right?: React.ReactNode; coin?: string }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <LinearGradient colors={['#9A2BE6', '#5B0899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[styles.screenTitleRow, styles.screenBand, { marginTop: -insets.top, paddingTop: insets.top + 14 }]}>
      {focused && <StatusBar style="light" />}
      <View style={[styles.bandRing, { right: -60, top: -80 }]} />
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={styles.screenSub}>{subtitle}</Text> : null}
        <Text style={styles.screenTitle}>{title}</Text>
      </View>
      {right ? <View style={{ flexDirection: 'row', gap: 10 }}>{right}</View> : null}
    </LinearGradient>
  );
}

// ── Band header (sub-screens) ──────────────────────────────────────────────
type BandAction = { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; tint?: string };
function GlassButton({ icon, onPress, tint }: BandAction) {
  return (
    <PressableScale onPress={onPress} style={styles.glassBtn}>
      <Ionicons name={icon} size={20} color={tint || '#FFF'} />
    </PressableScale>
  );
}
export function BandHeader({ title, left, right, children }: { title?: string; left?: BandAction; right?: BandAction; children?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <Animated.View entering={FadeInDown.duration(380)}>
      <LinearGradient colors={['#9A2BE6', '#5B0899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.screenBand, { marginTop: -insets.top, paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 18, marginBottom: 6 }]}>
        {focused && <StatusBar style="light" />}
        <View style={[styles.bandRing, { right: -70, top: -110 }]} />
        <View style={[styles.bandRing, { left: -90, bottom: -150, width: 200, height: 200 }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {left ? <GlassButton {...left} /> : <View style={{ width: 42 }} />}
          {children ? <View style={{ flex: 1 }}>{children}</View> : (
            <Text style={styles.bandTitle} numberOfLines={1}>{title}</Text>
          )}
          {right ? <GlassButton {...right} /> : <View style={{ width: 42 }} />}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

// ── Category icon ──────────────────────────────────────────────────────────
export function CategoryIcon({ category, size = 44, rounded = 14 }: { category?: string; size?: number; rounded?: number }) {
  const meta = categoryMeta(category);
  return (
    <View style={{
      width: size, height: size, borderRadius: rounded,
      backgroundColor: brand.primary + '14', alignItems: 'center', justifyContent: 'center',
    }}>
      <Ionicons name={meta.icon} size={size * 0.46} color={brand.primary} />
    </View>
  );
}

// ── Transaction row ────────────────────────────────────────────────────────
export function TransactionRow({
  t, onPress, currency, rates, showDate = false, last,
}: { t: Transaction; onPress?: () => void; currency: string; rates: Record<string, number> | null; showDate?: boolean; last?: boolean }) {
  const { c } = useTheme();
  const isIncome = t.type === 'income';
  const date = new Date(t.date);
  const meta = showDate
    ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return (
    <Animated.View entering={FadeInDown.duration(380).springify().damping(18)}>
    <PressableScale onPress={onPress} scaleTo={0.97} style={styles.txRow}>
      <CategoryIcon category={t.category} />
      <View style={[styles.txBody, !last && { borderBottomColor: c.divider, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={[styles.txTitle, { color: c.text }]} numberOfLines={1}>{t.category}</Text>
          <View style={styles.txMetaRow}>
            <Text style={[styles.txMeta, { color: c.textTertiary }]} numberOfLines={1}>
              {t.description ? `${t.description} · ${meta}` : meta}
            </Text>
            {t.receiptUrl ? <Ionicons name="attach" size={12} color={c.textTertiary} /> : null}
          </View>
        </View>
        <Text style={[styles.txAmount, { color: isIncome ? brand.income : c.text }]}>
          {isIncome ? '+' : '−'}{formatCurrency(t.amount, currency, rates)}
        </Text>
      </View>
    </PressableScale>
    </Animated.View>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
export function EmptyState({
  icon, title, message, action, onAction, compact,
}: { icon: IconName; title: string; message?: string; action?: string; onAction?: () => void; compact?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[styles.empty, compact && { paddingVertical: 24 }]}>
      <View style={{ marginBottom: 16 }}>
        <Coin3D size={compact ? 72 : 96} />
      </View>
      <Text style={[styles.emptyTitle, { color: c.text }]}>{title}</Text>
      {message ? <Text style={[styles.emptyMsg, { color: c.textSecondary }]}>{message}</Text> : null}
      {action ? <PrimaryButton title={action} onPress={onAction} icon="add" style={{ marginTop: 18, alignSelf: 'center' }} /> : null}
    </View>
  );
}

// ── Skeleton (shimmer-style pulse) ─────────────────────────────────────────
export function Skeleton({ width, height, radius: r = 10, style }: { width: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 750, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: r, backgroundColor: c.surfaceAlt }, a, style]} />;
}

export function TransactionSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 14 }}>
          <Skeleton width={44} height={44} radius={14} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="55%" height={12} />
            <Skeleton width="35%" height={10} />
          </View>
          <Skeleton width={64} height={14} />
        </View>
      ))}
    </View>
  );
}

// ── Search field ───────────────────────────────────────────────────────────
export function SearchField({ style, inputRef, ...props }: TextInputProps & { style?: StyleProp<ViewStyle>; inputRef?: React.Ref<TextInput> }) {
  const { c } = useTheme();
  return (
    <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }, style]}>
      <Ionicons name="search" size={18} color={brand.primary} />
      <TextInput
        ref={inputRef}
        placeholderTextColor={c.textTertiary}
        style={[styles.searchInput, { color: c.text }]}
        returnKeyType="search"
        {...props}
      />
      {props.value ? (
        <PressableScale onPress={() => props.onChangeText?.('')} hitSlop={10}>
          <Ionicons name="close-circle" size={18} color={c.textTertiary} />
        </PressableScale>
      ) : null}
    </View>
  );
}

// ── Toggle switch ──────────────────────────────────────────────────────────
export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  const x = useSharedValue(value ? 20 : 2);
  useEffect(() => { x.value = withTiming(value ? 20 : 2, { duration: 180 }); }, [value]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <PressableScale onPress={() => onChange(!value)} hitSlop={8}
      style={[styles.toggle, { backgroundColor: value ? brand.income : c.surfaceAlt }]}>
      <Animated.View style={[styles.toggleKnob, knob]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: brand.primary, borderWidth: 2 },
  primaryBtn: { height: 54, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22 },
  primaryBtnText: { color: '#FFF', fontSize: 16, fontFamily: F.heavy, letterSpacing: 0.2 },
  ghostBtn: { height: 54, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  ghostBtnText: { fontSize: 15, fontFamily: F.bold },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: radius.pill, borderWidth: 1 },
  chipText: { fontSize: 13.5, fontFamily: F.bold },
  segmented: { flexDirection: 'row', borderRadius: 999, padding: 4 },
  segPill: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 999, overflow: 'hidden' },
  segment: { flex: 1, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center' },
  segmentText: { fontSize: 13, fontFamily: F.bold },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontFamily: F.semibold, letterSpacing: -0.3 },
  sectionSub: { fontSize: 12.5, fontFamily: F.medium, marginTop: 2 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingBottom: 2 },
  sectionActionText: { fontSize: 13.5, fontFamily: F.semibold },
  screenTitleRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, paddingBottom: 26 },
  screenBand: { borderBottomLeftRadius: 32, borderBottomRightRadius: 32, marginBottom: 16, overflow: 'hidden' },
  glassBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  bandTitle: { flex: 1, textAlign: 'center', color: '#FFF', fontSize: 18, fontFamily: F.bold },
  bandRing: { position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)' },
  screenTitle: { fontSize: 36, fontFamily: F.heavy, letterSpacing: -1.2, color: '#FFF' },
  screenSub: { fontSize: 14, fontFamily: F.medium, color: 'rgba(255,255,255,0.75)', marginBottom: 2 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, gap: 14 },
  txBody: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingRight: 16 },
  txTitle: { fontSize: 15.5, fontFamily: F.semibold },
  txMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  txMeta: { fontSize: 12.5, fontFamily: F.medium, flexShrink: 1 },
  txAmount: { fontSize: 15.5, fontFamily: F.semibold, fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontFamily: F.heavy, marginBottom: 6 },
  emptyMsg: { fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 260 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: F.medium, paddingVertical: 0 },
  toggle: { width: 46, height: 28, borderRadius: 14, justifyContent: 'center' },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
});
