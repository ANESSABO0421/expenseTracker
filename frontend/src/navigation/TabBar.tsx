import { F } from '../theme/fonts';
import Button3D from '../components/ui/Button3D';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform, Keyboard, BackHandler, Pressable } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming, withSequence, interpolateColor,
  FadeIn, FadeOut, FadeInDown, SlideInDown, SlideOutDown,
} from 'react-native-reanimated';
import PressableScale from '../components/ui/PressableScale';
import { useTheme, brand } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

// `slot` is the position in a 5-slot row; slot 2 is reserved for the + button.
const TABS: { name: string; label: string; icon: IconName; iconActive: IconName; slot: number }[] = [
  { name: 'Home', label: 'Home', icon: 'home-outline', iconActive: 'home', slot: 0 },
  { name: 'Calendar', label: 'Calendar', icon: 'calendar-clear-outline', iconActive: 'calendar-clear', slot: 1 },
  { name: 'Transactions', label: 'Activity', icon: 'receipt-outline', iconActive: 'receipt', slot: 3 },
  { name: 'Analytics', label: 'Insights', icon: 'pie-chart-outline', iconActive: 'pie-chart', slot: 4 },
];

const QUICK_ADD: { key: string; label: string; sub: string; icon: IconName; color: string; params: object; grad: [string, string] }[] = [
  { key: 'expense', label: 'Expense', sub: 'Money out', icon: 'arrow-up', color: brand.expense, params: { type: 'expense' }, grad: ['#B04BFF', '#6E0FB8'] },
  { key: 'income', label: 'Income', sub: 'Money in', icon: 'arrow-down', color: brand.income, params: { type: 'income' }, grad: ['#3FD69A', '#14805A'] },
  { key: 'scan', label: 'Scan bill', sub: 'AI auto-fill', icon: 'scan', color: '#2E90FA', params: { type: 'expense', action: 'scan' }, grad: ['#F7C873', '#C9862B'] },
  { key: 'voice', label: 'Voice', sub: 'Just say it', icon: 'mic', color: brand.violet, params: { action: 'voice' }, grad: ['#FF8BB4', '#C2306A'] },
];

const SLOTS = 5;
const BAR_H = 68;
const RISE = 24; // how far the + button sits above the bar
const FAB = 58;
const PAD = 6;
const IS_IOS = Platform.OS === 'ios';

function TabItem({
  tab, focused, onPress, onLongPress,
}: { tab: typeof TABS[number]; focused: boolean; onPress: () => void; onLongPress: () => void }) {
  const { c } = useTheme();
  const idle = c.textSecondary;
  const active = brand.primary;

  const p = useSharedValue(focused ? 1 : 0);
  const bounce = useSharedValue(1);
  const mounted = useRef(false);

  useEffect(() => {
    p.value = withTiming(focused ? 1 : 0, { duration: 220 });
    if (focused && mounted.current) {
      bounce.value = withSequence(withTiming(0.92, { duration: 90 }), withSpring(1, { damping: 14, stiffness: 300 }));
    }
    mounted.current = true;
  }, [focused]);

  const iconWrap = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }, { translateY: 0 }] }));
  const filled = useAnimatedStyle(() => ({ opacity: p.value }));
  const outline = useAnimatedStyle(() => ({ opacity: 1 - p.value }));
  const label = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 8 * (1 - p.value) }, { scale: 0.8 + 0.2 * p.value }] }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}
    >
      <Animated.View style={[styles.iconBox, iconWrap]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, outline]}>
          <Ionicons name={tab.icon} size={22} color={idle} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, filled]}>
          <Ionicons name={tab.iconActive} size={22} color={active} />
        </Animated.View>
      </Animated.View>
      <Animated.Text style={[styles.label, { color: active }, label]} numberOfLines={1}>{tab.label}</Animated.Text>
    </Pressable>
  );
}

export default function TabBar({ state, navigation, insets }: BottomTabBarProps) {
  const { c, isDark } = useTheme();
  const [barW, setBarW] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [keyboardUp, setKeyboardUp] = useState(false);

  const dockBottom = Math.max(insets.bottom - 10, 12);
  const slotW = barW ? (barW - PAD * 2) / SLOTS : 0;
  const activeTab = TABS.find(t => t.name === state.routes[state.index]?.name);

  // ── Sliding "liquid" indicator ───────────────────────────────────────────
  const x = useSharedValue(0);
  const shown = useSharedValue(0);
  const stretch = useSharedValue(1);
  useEffect(() => {
    if (!slotW) return;
    if (!activeTab) { shown.value = withTiming(0, { duration: 150 }); return; }
    const target = PAD + activeTab.slot * slotW;
    if (shown.value < 0.5) {
      x.value = target; // appear in place, don't slide in from elsewhere
    } else {
      x.value = withSpring(target, { damping: 20, stiffness: 230, mass: 0.8 });
      stretch.value = withSequence(withTiming(1.06, { duration: 120 }), withSpring(1, { damping: 18, stiffness: 240 }));
    }
    shown.value = withTiming(1, { duration: 200 });
  }, [activeTab?.name, slotW]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }, { scaleX: stretch.value }],
  }));

  // ── + button / quick-add menu ────────────────────────────────────────────
  const open = useSharedValue(0);
  useEffect(() => { open.value = withSpring(menuOpen ? 1 : 0, { damping: 14, stiffness: 180 }); }, [menuOpen]);
  const plusStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.value * 135}deg` }] }));

  useEffect(() => {
    if (!menuOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setMenuOpen(false); return true; });
    return () => sub.remove();
  }, [menuOpen]);

  const quickAdd = (params: object) => {
    setMenuOpen(false);
    navigation.navigate('AddTransaction', params);
  };

  // ── Slide away while typing ──────────────────────────────────────────────
  const hidden = useSharedValue(0);
  useEffect(() => {
    const show = Keyboard.addListener(IS_IOS ? 'keyboardWillShow' : 'keyboardDidShow', () => {
      setKeyboardUp(true);
      hidden.value = withTiming(1, { duration: 200 });
    });
    const hide = Keyboard.addListener(IS_IOS ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      setKeyboardUp(false);
      hidden.value = withTiming(0, { duration: 240 });
    });
    return () => { show.remove(); hide.remove(); };
  }, []);
  const dockStyle = useAnimatedStyle(() => ({
    opacity: 1 - hidden.value,
    transform: [{ translateY: hidden.value * (BAR_H + RISE + dockBottom + 12) }],
  }));

  // ── Tab events (enables scroll-to-top on re-tap via useScrollToTop) ──────
  const onTabPress = (routeName: string) => {
    const route = state.routes.find(r => r.name === routeName);
    if (!route) return;
    setMenuOpen(false);
    const focused = state.routes[state.index]?.key === route.key;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
  };
  const onTabLongPress = (routeName: string) => {
    const route = state.routes.find(r => r.name === routeName);
    if (route) navigation.emit({ type: 'tabLongPress', target: route.key });
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Content dissolves under the dock instead of peeking out sharply below it */}
      <Animated.View style={[styles.fade, { height: dockBottom + BAR_H + 28 }, dockStyle]} pointerEvents="none">
        <LinearGradient colors={[c.bg + '00', c.bg + 'E6', c.bg]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>

      {/* Quick-add menu */}
      {menuOpen && (
        <>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={StyleSheet.absoluteFill}>
            {IS_IOS && <BlurView intensity={18} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
            <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={() => setMenuOpen(false)} accessibilityLabel="Close quick add" />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.springify().damping(22).stiffness(190)}
            exiting={SlideOutDown.duration(200)}
            style={[styles.sheet, { paddingBottom: dockBottom + BAR_H + 22 }]}
          >
            <LinearGradient colors={['#8E1FDC', '#4A0780']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderTopLeftRadius: 36, borderTopRightRadius: 36 }]} />
            <View style={[styles.ring, { right: -80, top: -120 }]} />
            <View style={styles.grabber} />
            <Text style={styles.sheetTitle}>Add money</Text>
            <Text style={styles.sheetSub}>Hold + to jump straight to a new expense</Text>

            <Animated.View entering={FadeInDown.delay(60).springify().damping(18).stiffness(200)}>
              <PressableScale onPress={() => quickAdd(QUICK_ADD[0].params)} scaleTo={0.97} style={styles.hero} accessibilityRole="button" accessibilityLabel="Add expense">
                <Button3D tone="violet" depth={4} shape={{ width: 50, height: 50, borderRadius: 25 }} onPress={() => quickAdd(QUICK_ADD[0].params)}><Ionicons name="arrow-up" size={24} color="#FFF" /></Button3D>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroLabel}>New expense</Text>
                  <Text style={styles.heroSub}>Type the amount, pick a category</Text>
                </View>
                <View style={styles.heroGo}><Ionicons name="chevron-forward" size={18} color={brand.primaryDeep} /></View>
              </PressableScale>
            </Animated.View>

            <View style={styles.roundRow}>
              {QUICK_ADD.slice(1).map((q, i) => (
                <Animated.View key={q.key} entering={FadeInDown.delay(120 + i * 50).springify().damping(18).stiffness(200)} style={{ alignItems: 'center', flex: 1 }}>
                  <Button3D onPress={() => quickAdd(q.params)} tone="glass" depth={6} style={{ marginBottom: 8 }} shape={{ width: 66, height: 66, borderRadius: 33 }} accessibilityRole="button" accessibilityLabel={`Add ${q.label}`}>
                    <Ionicons name={q.icon} size={26} color="#FFF" />
                  </Button3D>
                  <Text style={styles.roundLabel}>{q.label}</Text>
                  <Text style={styles.roundSub}>{q.sub}</Text>
                </Animated.View>
              ))}
            </View>
          </Animated.View>
        </>
      )}

      {/* Dock */}
      <Animated.View
        style={[styles.dock, { bottom: dockBottom }, dockStyle]}
        pointerEvents={keyboardUp ? 'none' : 'box-none'}
      >
        <View
          style={[styles.bar, { backgroundColor: c.surface, borderColor: c.border, shadowOpacity: isDark ? 0.5 : 0.1 }]}
          onLayout={e => setBarW(e.nativeEvent.layout.width)}
        >

          {slotW > 0 && (
            <Animated.View style={[styles.indicator, { width: slotW }, indicatorStyle]} pointerEvents="none">
              <View style={styles.indicatorPill} />
            </Animated.View>
          )}

          <View style={styles.row}>
            {TABS.slice(0, 2).map(t => (
              <TabItem key={t.name} tab={t} focused={activeTab?.name === t.name} onPress={() => onTabPress(t.name)} onLongPress={() => onTabLongPress(t.name)} />
            ))}
            <View style={styles.tab} />
            {TABS.slice(2).map(t => (
              <TabItem key={t.name} tab={t} focused={activeTab?.name === t.name} onPress={() => onTabPress(t.name)} onLongPress={() => onTabLongPress(t.name)} />
            ))}
          </View>
        </View>

        {/* + button */}
        <View style={styles.fabSlot} pointerEvents="box-none">
          <View style={[styles.fabRing, { backgroundColor: c.bg }]}>
            <Button3D
              onPress={() => setMenuOpen(o => !o)}
              onLongPress={() => quickAdd({ type: 'expense' })}
              delayLongPress={350}
              tone="violet"
              depth={6}
              shape={{ width: FAB, height: FAB, borderRadius: FAB / 2 }}
              accessibilityRole="button"
              accessibilityLabel={menuOpen ? 'Close quick add' : 'Quick add'}
              accessibilityState={{ expanded: menuOpen }}
            >
              <Animated.View style={plusStyle}>
                <Ionicons name="add" size={30} color="#FFF" />
              </Animated.View>
            </Button3D>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },

  dock: { position: 'absolute', left: 14, right: 14, height: BAR_H + RISE, justifyContent: 'flex-end' },
  bar: {
    height: BAR_H,
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 18,
  },
  clip: { borderRadius: BAR_H / 2, overflow: 'hidden' },
  row: { flex: 1, flexDirection: 'row', paddingHorizontal: PAD },

  indicator: { position: 'absolute', top: 0, height: 4, left: 0, alignItems: 'center' },
  indicatorPill: { width: 26, height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: brand.primary },

  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconBox: { width: 28, height: 26 },
  label: { fontSize: 11, lineHeight: 14, fontFamily: F.semibold, marginTop: 3 },

  fabSlot: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  fabRing: {
    width: FAB + 12,
    height: FAB + 12,
    borderRadius: (FAB + 12) / 2,
    marginTop: -6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: brand.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0,
    shadowRadius: 14,
    elevation: 0,
  },
  fab: { width: FAB, height: FAB, borderRadius: FAB / 2, alignItems: 'center', justifyContent: 'center' },

  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 20, paddingTop: 12, overflow: 'hidden' },
  ring: { position: 'absolute', width: 260, height: 260, borderRadius: 130, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FFF', borderRadius: 26, padding: 16 },
  heroIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: brand.primary, alignItems: 'center', justifyContent: 'center' },
  heroLabel: { color: '#1A1022', fontSize: 18, fontFamily: F.bold },
  heroSub: { color: '#7A6E86', fontSize: 13, fontFamily: F.regular, marginTop: 2 },
  heroGo: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1E6FB', alignItems: 'center', justifyContent: 'center' },
  roundRow: { flexDirection: 'row', marginTop: 22 },
  round: { width: 66, height: 66, borderRadius: 33, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  roundLabel: { color: '#FFF', fontSize: 14, fontFamily: F.semibold },
  roundSub: { color: 'rgba(255,255,255,0.6)', fontSize: 11.5, fontFamily: F.regular, marginTop: 1 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 18 },
  sheetTitle: { color: '#FFF', fontSize: 24, fontFamily: F.bold, letterSpacing: -0.6 },
  sheetSub: { color: 'rgba(255,255,255,0.7)', fontSize: 13.5, fontFamily: F.regular, marginTop: 4, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: '48%', flexGrow: 1 },
  big: { backgroundColor: '#221A2E', borderRadius: 26, padding: 16, borderWidth: 1, borderColor: '#2E2540' },
  bigIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 14, overflow: 'hidden' },
  bigGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.22)' },
  bigLabel: { color: '#FFF', fontSize: 17, fontFamily: F.semibold },
  bigSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12.5, fontFamily: F.regular, marginTop: 2 },
  menu: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 24,
  },
  menuHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 14 },
  menuTitle: { fontSize: 17, fontFamily: F.heavy, letterSpacing: -0.3 },
  menuHint: { fontSize: 11.5, fontFamily: F.semibold },
  menuRow: { flexDirection: 'row' },
  tile: { alignItems: 'center', paddingVertical: 4 },
  tileIcon: { width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  tileLabel: { fontSize: 13, fontFamily: F.heavy },
  tileSub: { fontSize: 10.5, fontFamily: F.semibold, marginTop: 1 },
  menuTail: {
    position: 'absolute',
    bottom: -8,
    alignSelf: 'center',
    width: 16,
    height: 16,
    transform: [{ rotate: '45deg' }],
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
