import { F } from '../theme/fonts';
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Dimensions, StyleSheet, TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInDown, FadeInUp, FadeOutUp, LinearTransition, useAnimatedStyle, withSpring, withTiming, useSharedValue, interpolateColor,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { useStore } from '../store/useStore';
import { useGoogleAuth } from '../utils/useGoogleAuth';
import CoinTowers3D from '../components/CoinTowers3D';
import Button3D from '../components/ui/Button3D';
import Onboarding from '../components/Onboarding';
import { useTheme, brand, radius } from '../theme';
import { PressableScale, Segmented } from '../components/ui';

const { height, width } = Dimensions.get('window');

type IconName = keyof typeof Ionicons.glyphMap;

function Field({ icon, label, right, value, ...props }: TextInputProps & { icon: IconName; label: string; right?: React.ReactNode }) {
  const { c } = useTheme();
  const f = useSharedValue(0);
  const up = useSharedValue(value ? 1 : 0);
  useEffect(() => { if (value) up.value = withTiming(1, { duration: 160 }); }, [value]);
  const box = useAnimatedStyle(() => ({
    borderColor: interpolateColor(f.value, [0, 1], [c.border, brand.primary]),
    transform: [{ translateY: -2 * f.value }],
    shadowOpacity: 0.35 * f.value,
  }));
  const lbl = useAnimatedStyle(() => ({
    transform: [{ translateY: -11 * up.value }, { scale: 1 - 0.22 * up.value }],
  }));
  return (
    <Animated.View style={[styles.field, { backgroundColor: c.surfaceAlt }, box]}>
      <View style={[styles.fieldIcon, { backgroundColor: c.surface }]}>
        <Ionicons name={icon} size={18} color={brand.primary} />
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.Text style={[styles.fieldLabel, { color: c.textSecondary, transformOrigin: 'left' } as any, lbl]}>{label}</Animated.Text>
        <TextInput
          value={value}
          selectionColor={brand.primary}
          onFocus={() => { f.value = withSpring(1, { damping: 16 }); up.value = withTiming(1, { duration: 160 }); }}
          onBlur={() => { f.value = withSpring(0, { damping: 16 }); if (!value) up.value = withTiming(0, { duration: 160 }); }}
          style={[styles.fieldInput, { color: c.text }]}
          {...props}
        />
      </View>
      {right}
    </Animated.View>
  );
}

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH = [
  { label: 'Too short', color: '#E5484D' },
  { label: 'Weak', color: '#F76B15' },
  { label: 'Okay', color: '#F5C76A' },
  { label: 'Good', color: '#46C38E' },
  { label: 'Strong', color: '#1FA971' },
];

export default function WelcomeScreen() {
  const [showIntro, setShowIntro] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { login, register, isLoading, error } = useStore();
  const { promptAsync } = useGoogleAuth();
  const { c, isDark, toggle } = useTheme();
  const isLogin = mode === 'login';

  const canSubmit = !!email && !!password && (isLogin || !!name);
  const pwScore = strength(password);

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (isLogin) login(email, password);
    else register(name, email, password);
  };

  if (showIntro) return <Onboarding onDone={() => setShowIntro(false)} />;

  return (
    <View style={[styles.container, { backgroundColor: '#3A0668' }]}>
      <StatusBar style="light" animated />
      <LinearGradient colors={['#A43BEF', '#4A0780']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.ring, { width: 420, height: 420, borderRadius: 210, top: -120, right: -160 }]} />
      <View style={[styles.ring, { width: 300, height: 300, borderRadius: 150, top: 120, left: -170 }]} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} bounces={false} keyboardShouldPersistTaps="handled">
          <SafeAreaView edges={['top']}>
            <View style={styles.topRow}>
              <Button3D tone="glass" depth={3} onPress={toggle} shape={{ width: 42, height: 42, borderRadius: 21 }} accessibilityLabel="Switch theme">
                <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color="#FFF" />
              </Button3D>
            </View>
            <View style={styles.brandBlock}>
              <CoinTowers3D size={210} />
              <Animated.Text entering={FadeInDown.delay(500).springify()} style={styles.appName}>Spendova</Animated.Text>
              <Animated.Text entering={FadeInDown.delay(620).springify()} style={styles.tagline}>Know where every rupee goes</Animated.Text>
            </View>
          </SafeAreaView>

          <Animated.View entering={FadeInUp.delay(200).springify().damping(18)} style={[styles.sheet, { backgroundColor: c.surface }]}>
            <View style={[styles.grabber, { backgroundColor: c.border }]} />
            <Animated.View key={mode} entering={FadeInDown.duration(320)}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>{isLogin ? 'Welcome back' : 'Create your account'}</Text>
              <Text style={[styles.sheetSub, { color: c.textSecondary }]}>
                {isLogin ? 'Sign in to see your money at a glance.' : 'Free, and it takes under a minute.'}
              </Text>
            </Animated.View>

            <Segmented value={mode} onChange={setMode} options={[{ key: 'login', label: 'Sign in' }, { key: 'register', label: 'Create account' }]} style={{ marginBottom: 18 }} />

            {error ? (
              <Animated.View entering={FadeInDown.duration(300)} style={[styles.errorBox, { backgroundColor: c.expenseSoft }]}>
                <Ionicons name="alert-circle" size={17} color={brand.expense} />
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}

            <Animated.View layout={LinearTransition.springify().damping(18)} style={{ gap: 12 }}>
              {!isLogin && (
                <Animated.View entering={FadeInDown.springify().damping(16)} exiting={FadeOutUp.duration(150)}>
                  <Field icon="person-outline" label="Full name" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
                </Animated.View>
              )}
              <Field icon="mail-outline" label="Email address" value={email} onChangeText={setEmail}
                keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" autoComplete="email" />
              <Field
                icon="lock-closed-outline"
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                textContentType={isLogin ? 'password' : 'newPassword'}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                right={
                  <PressableScale onPress={() => setShowPassword(s => !s)} hitSlop={10} accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.textTertiary} />
                  </PressableScale>
                }
              />

              {!isLogin && password.length > 0 && (
                <Animated.View entering={FadeInDown.duration(200)} style={styles.strengthRow}>
                  {[0, 1, 2, 3].map(i => (
                    <View key={i} style={[styles.strengthBar, { backgroundColor: i < pwScore ? STRENGTH[pwScore].color : c.surfaceAlt }]} />
                  ))}
                  <Text style={[styles.strengthText, { color: STRENGTH[pwScore].color }]}>{STRENGTH[pwScore].label}</Text>
                </Animated.View>
              )}

              <Button3D tone="violet" depth={5} onPress={handleSubmit} disabled={!canSubmit || isLoading} style={{ marginTop: 8 }}
                shape={{ width: width - 48, height: 58, borderRadius: 29 }} contentStyle={{ flexDirection: 'row', gap: 8 }}
                accessibilityRole="button" accessibilityLabel={isLogin ? 'Sign in' : 'Create account'}>
                {isLoading ? <ActivityIndicator color="#FFF" /> : <>
                  <Text style={styles.ctaText}>{isLogin ? 'Sign in' : 'Create account'}</Text>
                  <Ionicons name="arrow-forward" size={19} color="#FFF" />
                </>}
              </Button3D>

              <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
                <Text style={[styles.dividerText, { color: c.textTertiary }]}>or</Text>
                <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
              </View>

              <Button3D tone={isDark ? 'dark' : 'light'} depth={5} onPress={() => promptAsync()}
                shape={{ width: width - 48, height: 56, borderRadius: 28 }} contentStyle={{ flexDirection: 'row', gap: 10 }}
                accessibilityRole="button" accessibilityLabel="Continue with Google">
                <Svg width={20} height={20} viewBox="0 0 48 48">
                  <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </Svg>
                <Text style={[styles.googleText, { color: c.text }]}>Continue with Google</Text>
              </Button3D>

              <PressableScale onPress={() => setMode(isLogin ? 'register' : 'login')} style={styles.switchRow}>
                <Text style={[styles.switchText, { color: c.textSecondary }]}>
                  {isLogin ? 'New to Spendova? ' : 'Already have an account? '}
                  <Text style={{ color: brand.primary, fontFamily: F.semibold }}>{isLogin ? 'Create an account' : 'Sign in'}</Text>
                </Text>
              </PressableScale>
            </Animated.View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  ring: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)' },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, paddingTop: 6 },
  brandBlock: { alignItems: 'center', paddingTop: 4, paddingBottom: 30 },
  appName: { color: '#FFF', fontSize: 40, fontFamily: F.heavy, letterSpacing: -1.5, marginTop: 6 },
  tagline: { color: 'rgba(255,255,255,0.78)', fontSize: 15, fontFamily: F.regular, marginTop: 4 },

  sheet: { flexGrow: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 34 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 18 },
  sheetTitle: { fontSize: 26, fontFamily: F.bold, letterSpacing: -0.7 },
  sheetSub: { fontSize: 14.5, fontFamily: F.regular, marginTop: 4, marginBottom: 18 },

  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginBottom: 14 },
  errorText: { flex: 1, color: brand.expense, fontSize: 13, fontFamily: F.semibold },

  field: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 62, borderRadius: 20, paddingHorizontal: 10, borderWidth: 1.5,
    shadowColor: brand.primary, shadowOffset: { width: 0, height: 6 }, shadowRadius: 14 },
  fieldIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { position: 'absolute', left: 0, fontSize: 15.5, fontFamily: F.regular },
  fieldInput: { fontSize: 15.5, fontFamily: F.semibold, paddingVertical: 0, paddingTop: 16, height: 46 },

  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -2 },
  strengthBar: { flex: 1, height: 5, borderRadius: 3 },
  strengthText: { fontSize: 12, fontFamily: F.semibold, marginLeft: 6, minWidth: 60, textAlign: 'right' },

  ctaText: { color: '#FFF', fontSize: 17, fontFamily: F.bold },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12.5, fontFamily: F.medium },
  googleText: { fontSize: 15.5, fontFamily: F.semibold },
  switchRow: { alignItems: 'center', paddingVertical: 8, marginTop: 4 },
  switchText: { fontSize: 14, fontFamily: F.regular },
});
