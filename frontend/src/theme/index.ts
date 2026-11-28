import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'nativewind';

// ── Brand ──────────────────────────────────────────────────────────────────
// Deep violet with white sheets. One accent, used with confidence. Colour is otherwise reserved
// for meaning: income and expense.
export const brand = {
  primary: '#820AD1',
  primaryDeep: '#5B0899',
  hot: '#A43BEF',
  income: '#1F8F64',
  expense: '#C4503F',
  gold: '#D4B26A',
  emerald: '#48C79A',
  fire: '#FF6B35',
  violet: '#7A5AF8',
};

const light = {
  bg: '#F6F3FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EEECF6',
  elevated: '#FFFFFF',
  text: '#121019',
  textSecondary: '#656176',
  textTertiary: '#9894A8',
  border: '#E6E3F1',
  divider: '#ECEAF4',
  overlay: 'rgba(15,16,24,0.45)',
  primarySoft: 'rgba(130,10,209,0.10)',
  incomeSoft: 'rgba(18,183,106,0.10)',
  expenseSoft: 'rgba(240,68,56,0.10)',
  shadow: '#2A2360',
  heroGradient: ['#9A2BE6', '#5B0899'] as readonly [string, string],
  tabBar: '#FFFFFF',
};

const dark: typeof light = {
  bg: '#0D0A13',
  surface: '#17121F',
  surfaceAlt: '#221A2E',
  elevated: '#1F1C33',
  text: '#F4F5F8',
  textSecondary: '#9A9DAB',
  textTertiary: '#5E6170',
  border: '#2D2946',
  divider: '#262239',
  overlay: 'rgba(0,0,0,0.6)',
  primarySoft: 'rgba(164,59,239,0.22)',
  incomeSoft: 'rgba(18,183,106,0.16)',
  expenseSoft: 'rgba(240,68,56,0.16)',
  shadow: '#000000',
  heroGradient: ['#6E14B0', '#3A0866'] as readonly [string, string],
  tabBar: '#18162A',
};

export type Palette = typeof light;
export const palettes = { light, dark };

/** Provided by ThemeTransitionProvider: switches theme behind a crossfade. */
export const ThemeToggleContext = createContext<(() => void) | null>(null);

export const radius = { sm: 12, md: 18, lg: 26, xl: 32, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const shadow = (c: Palette, level: 1 | 2 | 3 = 1) => ({
  shadowColor: c.shadow,
  shadowOffset: { width: 0, height: level * 3 },
  shadowOpacity: c === dark ? 0.35 : 0.05 + level * 0.02,
  shadowRadius: 6 + level * 5,
  elevation: level * 3,
});

/**
 * Single source of truth for colours. Reads NativeWind's colour scheme so the
 * existing theme toggle keeps working everywhere; `toggle` animates the switch
 * when rendered inside ThemeTransitionProvider.
 */
export function useTheme() {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const animatedToggle = useContext(ThemeToggleContext);
  const isDark = colorScheme === 'dark';
  const toggle = animatedToggle ?? toggleColorScheme;
  return useMemo(
    () => ({ isDark, c: isDark ? dark : light, toggle }),
    [isDark, toggle]
  );
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥', CAD: 'CA$', AUD: 'A$',
};

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
