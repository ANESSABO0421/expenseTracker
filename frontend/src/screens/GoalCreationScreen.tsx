import { F } from '../theme/fonts';
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Image, StyleSheet, Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight, FadeOutLeft, ZoomIn, useAnimatedStyle, useSharedValue, withSpring, withTiming, withRepeat, withSequence } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { useStore, GoalPlan } from '../store/useStore';
import { api } from '../utils/api';
import { formatCurrency, toBaseAmount } from '../utils/formatCurrency';
import { useTheme, brand, radius, shadow, CURRENCY_SYMBOLS } from '../theme';
import { PressableScale } from '../components/ui';
import Button3D from '../components/ui/Button3D';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';

const { width } = Dimensions.get('window');
const CARD_W = (width - 40 - 12) / 2;
const GOAL_GRADIENT = [brand.hot, brand.primaryDeep] as const;

type IconName = keyof typeof Ionicons.glyphMap;
const CATEGORY_OPTIONS: { key: string; label: string; hint: string; emoji: string; category: string; icon: IconName; grad: [string, string] }[] = [
  { key: 'macbook', label: 'Laptop', hint: 'MacBook, work setup', emoji: '💻', category: 'tech', icon: 'laptop-outline', grad: ['#7DA8FF', '#3A5BD9'] },
  { key: 'phone', label: 'Phone', hint: 'New handset', emoji: '📱', category: 'tech', icon: 'phone-portrait-outline', grad: ['#B57BFF', '#6A1FD0'] },
  { key: 'car', label: 'Car or bike', hint: 'Down payment', emoji: '🚗', category: 'vehicle', icon: 'car-sport-outline', grad: ['#FF8F7A', '#D2443A'] },
  { key: 'home', label: 'Home', hint: 'Rent deposit, house', emoji: '🏠', category: 'home', icon: 'home-outline', grad: ['#5FD3A8', '#14805A'] },
  { key: 'travel', label: 'Travel', hint: 'Trip, flights', emoji: '✈️', category: 'travel', icon: 'airplane-outline', grad: ['#62D2F2', '#1C82B8'] },
  { key: 'education', label: 'Education', hint: 'Course, degree', emoji: '🎓', category: 'education', icon: 'school-outline', grad: ['#FFC870', '#D18516'] },
  { key: 'wedding', label: 'Wedding', hint: 'The big day', emoji: '❤️', category: 'wedding', icon: 'heart-outline', grad: ['#FF8DB8', '#C2306A'] },
  { key: 'gaming', label: 'Gaming', hint: 'Console, PC build', emoji: '🎮', category: 'gaming', icon: 'game-controller-outline', grad: ['#8C8CFF', '#3B33C9'] },
  { key: 'custom', label: 'Something else', hint: 'Name your own', emoji: '🎯', category: 'custom', icon: 'sparkles-outline', grad: ['#C77DFF', '#5B0899'] },
];

const DEADLINE_PRESETS = [
  { label: '3 months', months: 3, icon: 'flash' as const },
  { label: '6 months', months: 6, icon: 'walk' as const },
  { label: '1 year', months: 12, icon: 'calendar' as const },
  { label: '2 years', months: 24, icon: 'hourglass' as const },
  { label: 'No deadline', months: null as number | null, icon: 'infinite' as const },
];

const TOTAL_STEPS = 5;
const STEPS = [
  { title: '', sub: '' },
  { title: 'What are you saving for?', sub: 'Pick one. You can rename it next.' },
  { title: 'Make it yours', sub: 'A name and a photo you will want to see every day.' },
  { title: 'How much do you need?', sub: 'Your best estimate is fine. You can edit it later.' },
  { title: 'When do you want it?', sub: 'We will work out what to set aside each month.' },
  { title: 'Your plan is ready', sub: 'Built from your target, timeline and saving habits.' },
];
const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

export default function GoalCreationScreen({ navigation }: any) {
  const { user, currency, exchangeRates, enableConversion, getGoalPlan, createGoal, transactions } = useStore();
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const rates = enableConversion ? exchangeRates : null;

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<typeof CATEGORY_OPTIONS[0] | null>(null);
  const [title, setTitle] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [targetAmount, setTargetAmount] = useState('');
  const [deadlineMonths, setDeadlineMonths] = useState<number | null | undefined>(undefined);
  const [plan, setPlan] = useState<GoalPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const progress = useSharedValue(1 / TOTAL_STEPS);
  useEffect(() => { progress.value = withTiming(step / TOTAL_STEPS, { duration: 350 }); }, [step]);
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const deadlineDate = (months = deadlineMonths): string | null => {
    if (!months) return null;
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toISOString();
  };

  // Target is typed in the display currency; the goal is stored in the base currency
  const targetBase = toBaseAmount(Number(targetAmount) || 0, currency, rates);

  const avgMonthlySaving = (() => {
    if (!transactions?.length) return 0;
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const months = Math.max(1, transactions.length / 15);
    return Math.max(0, Math.round((income - expense) / months));
  })();

  const goNext = () => setStep(s => Math.min(TOTAL_STEPS, s + 1));
  const goBack = () => {
    if (step === 1) { navigation.goBack(); return; }
    setStep(s => s - 1);
  };

  const selectCategory = (opt: typeof CATEGORY_OPTIONS[0]) => {
    setCategory(opt);
    setTitle(opt.key !== 'custom' ? opt.label : '');
    goNext();
  };

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Permission needed', text2: 'Allow access to add a photo.' });
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.7, base64: true, aspect: [4, 3] })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 0.7, base64: true, aspect: [4, 3] });

    if (result.canceled || !result.assets[0]?.base64) return;

    setImageUri(result.assets[0].uri);
    setIsUploadingImage(true);
    try {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      const response = await api.post(`/upload`, { base64Image });
      setImageUrl(response.data.data.receiptUrl);
    } catch {
      Toast.show({ type: 'error', text1: 'Upload failed', text2: 'Using the default look instead.' });
      setImageUri(null);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const generatePlan = async () => {
    setIsGeneratingPlan(true);
    const result = await getGoalPlan({ title, targetAmount: targetBase, deadline: deadlineDate(), avgMonthlySaving });
    setPlan(result);
    setIsGeneratingPlan(false);
  };

  const handleNameNext = () => (title.trim() ? goNext() : Toast.show({ type: 'error', text1: 'Name your goal' }));

  const handleAmountNext = () => {
    const amt = Number(targetAmount);
    if (!amt || amt <= 0) {
      Toast.show({ type: 'error', text1: 'Enter a target amount', text2: 'How much are you saving toward this?' });
      return;
    }
    goNext();
  };

  const handleDeadlineNext = () => {
    if (deadlineMonths === undefined) {
      Toast.show({ type: 'error', text1: 'Pick a timeframe', text2: 'Even "No deadline" is a valid choice.' });
      return;
    }
    goNext();
    generatePlan();
  };

  const handleCommit = async () => {
    if (!user?._id || !plan) return;
    setIsCreating(true);
    const goal = await createGoal({
      user: user._id,
      title,
      category: (category?.category || 'custom') as any,
      emoji: category?.emoji || '🎯',
      imageUrl: imageUrl || undefined,
      targetAmount: targetBase,
      deadline: deadlineDate(),
      requiredMonthly: plan.requiredMonthly,
      requiredWeekly: plan.requiredWeekly,
      requiredDaily: plan.requiredDaily,
      projectedCompletionDate: plan.projectedCompletionDate,
    } as any);
    setIsCreating(false);
    if (goal) navigation.replace('GoalDetail', { goalId: goal._id });
  };

  const cta: Record<number, { title: string; onPress: () => void; loading?: boolean; disabled?: boolean } | null> = {
    1: null,
    2: { title: 'Continue', onPress: handleNameNext, disabled: isUploadingImage },
    3: { title: 'Continue', onPress: handleAmountNext },
    4: { title: 'Generate my plan', onPress: handleDeadlineNext },
    5: { title: "I'm in", onPress: handleCommit, loading: isCreating, disabled: isGeneratingPlan || !plan },
  };
  const current = cta[step];

  const focused = useIsFocused();
  const sym = CURRENCY_SYMBOLS[currency] || currency;
  const cat = category || CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];
  const amountNum = Number(targetAmount) || 0;

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      {focused && <StatusBar style="light" />}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Immersive header: back, step pills, title */}
        <LinearGradient colors={['#9A2BE6', '#4A0780']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[styles.band, { paddingTop: insets.top + 10 }]}>
          <View style={[styles.ring, { right: -80, top: -110 }]} />
          <View style={styles.bandTop}>
            <Button3D tone="glass" depth={3} onPress={goBack} shape={{ width: 42, height: 42, borderRadius: 21 }} accessibilityLabel={step === 1 ? 'Close' : 'Back'}>
              <Ionicons name={step === 1 ? 'close' : 'chevron-back'} size={20} color="#FFF" />
            </Button3D>
            <View style={styles.pills}>
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <StepPill key={i} state={i + 1 < step ? 'done' : i + 1 === step ? 'active' : 'todo'} />
              ))}
            </View>
            <Text style={styles.stepCount}>{step}/{TOTAL_STEPS}</Text>
          </View>
          <Animated.View key={`t${step}`} entering={FadeInDown.duration(380)}>
            <Text style={styles.bandTitle}>{STEPS[step].title}</Text>
            <Text style={styles.bandSub}>{STEPS[step].sub}</Text>
          </Animated.View>
        </LinearGradient>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Animated.View key={step} entering={FadeInRight.springify().damping(18)} exiting={FadeOutLeft.duration(150)}>

            {/* Step 1 — category */}
            {step === 1 && (
              <View style={styles.grid}>
                {CATEGORY_OPTIONS.map((opt, i) => {
                  const sel = category?.key === opt.key;
                  return (
                    <Animated.View key={opt.key} entering={FadeInDown.delay(i * 45).springify().damping(16)}>
                      <PressableScale onPress={() => selectCategory(opt)} scaleTo={0.95}
                        style={[styles.card, { backgroundColor: c.surface, borderColor: sel ? brand.primary : c.border }]}>
                        <GlossIcon icon={opt.icon} grad={opt.grad} size={48} />
                        <Text style={[styles.cardLabel, { color: c.text }]} numberOfLines={1}>{opt.label}</Text>
                        <Text style={[styles.cardHint, { color: c.textSecondary }]} numberOfLines={1}>{opt.hint}</Text>
                      </PressableScale>
                    </Animated.View>
                  );
                })}
              </View>
            )}

            {/* Step 2 — live goal card preview */}
            {step === 2 && (
              <View>
                <PressableScale onPress={() => pickImage(false)} disabled={isUploadingImage} scaleTo={0.98} style={styles.preview}>
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} />
                  ) : (
                    <LinearGradient colors={cat.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
                      <View style={[styles.ring, { width: 260, height: 260, borderRadius: 130, right: -90, top: -90 }]} />
                      <Ionicons name={cat.icon} size={130} color="rgba(255,255,255,0.14)" style={{ position: 'absolute', right: -10, bottom: -14 }} />
                    </LinearGradient>
                  )}
                  <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} start={{ x: 0, y: 0.35 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
                  <View style={styles.previewChip}>
                    {isUploadingImage ? <ActivityIndicator color="#FFF" size="small" /> : <Ionicons name="image-outline" size={14} color="#FFF" />}
                    <Text style={styles.previewChipText}>{imageUri ? 'Change photo' : 'Add photo'}</Text>
                  </View>
                  <View style={styles.previewBottom}>
                    <GlossIcon icon={cat.icon} grad={cat.grad} size={40} />
                    <Text style={styles.previewTitle} numberOfLines={1}>{title || 'Your goal'}</Text>
                  </View>
                </PressableScale>

                <Text style={[styles.label, { color: c.textSecondary }]}>Goal name</Text>
                <View style={[styles.inputWrap, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <TextInput value={title} onChangeText={setTitle} placeholder='e.g. MacBook Pro 14"' placeholderTextColor={c.textTertiary}
                    style={[styles.input, { color: c.text }]} selectionColor={brand.primary} autoFocus maxLength={40} />
                  {!!title && <Text style={{ color: c.textTertiary, fontSize: 12, fontFamily: F.medium }}>{title.length}/40</Text>}
                </View>

                <View style={styles.photoRow}>
                  <PhotoButton icon="images-outline" label="Gallery" onPress={() => pickImage(false)} />
                  <PhotoButton icon="camera-outline" label="Camera" onPress={() => pickImage(true)} />
                </View>
              </View>
            )}

            {/* Step 3 — target amount */}
            {step === 3 && (
              <View>
                <View style={[styles.amountCard, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <GlossIcon icon={cat.icon} grad={cat.grad} size={44} />
                  <Text style={[styles.amountFor, { color: c.textSecondary }]} numberOfLines={1}>{title}</Text>
                  <View style={styles.amountRow}>
                    <Text style={[styles.amountSymbol, { color: brand.primary }]}>{sym}</Text>
                    <Text style={[styles.amountInput, { color: targetAmount ? c.text : c.textTertiary }]}>
                      {amountNum ? amountNum.toLocaleString('en-IN') : '0'}
                    </Text>
                    <TextInput value={targetAmount} onChangeText={t => setTargetAmount(t.replace(/[^0-9.]/g, ''))}
                      keyboardType="decimal-pad" autoFocus caretHidden style={styles.ghostInput} accessibilityLabel="Target amount" />
                  </View>
                </View>
                <View style={styles.quickRow}>
                  {QUICK_AMOUNTS.map(q => (
                    <PressableScale key={q} onPress={() => setTargetAmount(String(amountNum + q))} scaleTo={0.92}
                      style={[styles.quick, { backgroundColor: c.surfaceAlt }]}>
                      <Text style={[styles.quickText, { color: c.text }]}>+{q >= 100000 ? `${q / 100000}L` : `${q / 1000}k`}</Text>
                    </PressableScale>
                  ))}
                </View>
                {avgMonthlySaving > 0 && (
                  <View style={[styles.hint, { backgroundColor: c.incomeSoft }]}>
                    <Ionicons name="trending-up" size={16} color={brand.income} />
                    <Text style={[styles.hintText, { color: c.text }]}>
                      You save about <Text style={{ fontFamily: F.bold }}>{formatCurrency(avgMonthlySaving, currency, rates)} a month</Text>.
                      {amountNum > 0 ? ` That's about ${Math.ceil(amountNum / avgMonthlySaving)} months at your current pace.` : ''}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Step 4 — timeline */}
            {step === 4 && (
              <View style={{ gap: 12 }}>
                {DEADLINE_PRESETS.map((p, i) => {
                  const selected = deadlineMonths === p.months;
                  const d = deadlineDate(p.months);
                  const perMonth = p.months && amountNum ? amountNum / p.months : null;
                  return (
                    <Animated.View key={p.label} entering={FadeInDown.delay(i * 50).springify().damping(16)}>
                      <PressableScale onPress={() => setDeadlineMonths(p.months)} scaleTo={0.98}
                        style={[styles.option, { backgroundColor: selected ? brand.primary : c.surface, borderColor: selected ? brand.primary : c.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optionTitle, { color: selected ? '#FFF' : c.text }]}>{p.label}</Text>
                          <Text style={[styles.optionSub, { color: selected ? 'rgba(255,255,255,0.75)' : c.textSecondary }]}>
                            {d ? `Done by ${new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : 'Save whenever you can'}
                          </Text>
                        </View>
                        {perMonth ? (
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[styles.optionAmt, { color: selected ? '#FFF' : c.text }]}>{formatCurrency(perMonth, currency, null)}</Text>
                            <Text style={[styles.optionSub, { color: selected ? 'rgba(255,255,255,0.75)' : c.textSecondary }]}>a month</Text>
                          </View>
                        ) : (
                          <Ionicons name="infinite" size={22} color={selected ? '#FFF' : c.textSecondary} />
                        )}
                      </PressableScale>
                    </Animated.View>
                  );
                })}
              </View>
            )}

            {/* Step 5 — plan */}
            {step === 5 && (
              isGeneratingPlan || !plan ? <PlanLoading /> : (
                <View>
                  <Animated.View entering={ZoomIn.springify().damping(14)}>
                    <LinearGradient colors={cat.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.planHero}>
                      <View style={[styles.ring, { width: 240, height: 240, borderRadius: 120, right: -80, top: -90 }]} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <GlossIcon icon={cat.icon} grad={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.1)']} size={46} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.planTitle} numberOfLines={1}>{title}</Text>
                          <Text style={styles.planTarget}>Target {formatCurrency(amountNum, currency, null)}</Text>
                        </View>
                      </View>
                      <Text style={styles.planBig}>{formatCurrency(plan.requiredMonthly, currency, rates)}</Text>
                      <Text style={styles.planBigLabel}>to set aside each month</Text>
                      <Text style={styles.planQuote}>{plan.motivationalLine}</Text>
                    </LinearGradient>
                  </Animated.View>

                  <View style={styles.planStats}>
                    {[
                      { value: plan.requiredWeekly, label: 'Each week', icon: 'calendar-outline' as IconName },
                      { value: plan.requiredDaily, label: 'Each day', icon: 'sunny-outline' as IconName },
                    ].map(({ value, label, icon }, i) => (
                      <Animated.View key={label} entering={FadeInDown.delay(150 + i * 80).springify()} style={[styles.planStat, { backgroundColor: c.surface, borderColor: c.border }]}>
                        <Ionicons name={icon} size={18} color={brand.primary} />
                        <Text style={[styles.planStatValue, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>{formatCurrency(value, currency, rates)}</Text>
                        <Text style={[styles.planStatLabel, { color: c.textSecondary }]}>{label}</Text>
                      </Animated.View>
                    ))}
                  </View>

                  <Animated.View entering={FadeInDown.delay(320).springify()} style={[styles.hint, { backgroundColor: c.surfaceAlt }]}>
                    <Ionicons name="flag-outline" size={16} color={brand.primary} />
                    <Text style={[styles.hintText, { color: c.text }]}>
                      On track to finish by{' '}
                      <Text style={{ fontFamily: F.bold }}>
                        {new Date(plan.projectedCompletionDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </Text>
                    </Text>
                  </Animated.View>
                </View>
              )
            )}
          </Animated.View>
        </ScrollView>

        {current && (
          <View style={[styles.bottomBar, { backgroundColor: c.bg, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 16) }]}>
            <Button3D tone="violet" depth={5} onPress={current.onPress} disabled={current.disabled || current.loading}
              shape={{ width: width - 40, height: 58, borderRadius: 29 }} contentStyle={{ flexDirection: 'row', gap: 8 }}
              accessibilityRole="button" accessibilityLabel={current.title}>
              {current.loading ? <ActivityIndicator color="#FFF" /> : <>
                <Text style={styles.ctaText}>{step === 5 ? 'Start saving' : current.title}</Text>
                <Ionicons name={step === 5 ? 'checkmark' : 'arrow-forward'} size={19} color="#FFF" />
              </>}
            </Button3D>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

// ── Pieces ─────────────────────────────────────────────────────────────────
function StepPill({ state }: { state: 'done' | 'active' | 'todo' }) {
  const w = useSharedValue(state === 'active' ? 26 : 8);
  useEffect(() => { w.value = withSpring(state === 'active' ? 26 : 8, { damping: 16, stiffness: 200 }); }, [state]);
  const st = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[styles.pill, { backgroundColor: state === 'todo' ? 'rgba(255,255,255,0.28)' : state === 'active' ? '#FFF' : '#F5C76A' }, st]} />;
}

function GlossIcon({ icon, grad, size }: { icon: IconName; grad: [string, string]; size: number }) {
  return (
    <View style={{ width: size, height: size + 4 }}>
      <View style={{ position: 'absolute', top: 4, width: size, height: size, borderRadius: size * 0.32, backgroundColor: 'rgba(0,0,0,0.22)' }} />
      <LinearGradient colors={grad} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}
        style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.22)' }} />
        <Ionicons name={icon} size={size * 0.48} color="#FFF" />
      </LinearGradient>
    </View>
  );
}

function PhotoButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { c, isDark } = useTheme();
  return (
    <Button3D tone={isDark ? 'dark' : 'light'} depth={4} onPress={onPress} shape={{ width: (width - 52) / 2, height: 52, borderRadius: 18 }}
      contentStyle={{ flexDirection: 'row', gap: 8 }} accessibilityLabel={label}>
      <Ionicons name={icon} size={18} color={isDark ? '#FFF' : brand.primaryDeep} />
      <Text style={{ color: c.text, fontSize: 15, fontFamily: F.semibold }}>{label}</Text>
    </Button3D>
  );
}

function PlanLoading() {
  const { c } = useTheme();
  const r = useSharedValue(0);
  useEffect(() => { r.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 0.9 + r.value * 0.15 }, { rotate: `${r.value * 20 - 10}deg` }], opacity: 0.7 + r.value * 0.3 }));
  return (
    <View style={styles.thinking}>
      <Animated.View style={st}>
        <GlossIcon icon="sparkles" grad={['#C77DFF', '#5B0899']} size={64} />
      </Animated.View>
      <Text style={[styles.thinkingText, { color: c.text }]}>Working out your plan</Text>
      <Text style={[styles.thinkingSub, { color: c.textSecondary }]}>Looking at your target, timeline and saving habits</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  band: { paddingHorizontal: 20, paddingBottom: 26, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  ring: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)' },
  bandTop: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  pills: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center' },
  pill: { height: 8, borderRadius: 4 },
  stepCount: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontFamily: F.semibold },
  bandTitle: { color: '#FFF', fontSize: 30, fontFamily: F.bold, letterSpacing: -0.8, lineHeight: 35 },
  bandSub: { color: 'rgba(255,255,255,0.75)', fontSize: 14.5, fontFamily: F.regular, marginTop: 6, lineHeight: 20 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: CARD_W, borderRadius: 24, borderWidth: 1.5, padding: 16, gap: 4 },
  cardLabel: { fontSize: 16, fontFamily: F.semibold, marginTop: 10 },
  cardHint: { fontSize: 12.5, fontFamily: F.regular },

  preview: { height: 210, borderRadius: 28, overflow: 'hidden' },
  previewChip: { position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  previewChipText: { color: '#FFF', fontSize: 12.5, fontFamily: F.semibold },
  previewBottom: { position: 'absolute', left: 18, right: 18, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewTitle: { flex: 1, color: '#FFF', fontSize: 24, fontFamily: F.bold, letterSpacing: -0.5 },
  label: { fontSize: 13, fontFamily: F.semibold, marginTop: 22, marginBottom: 8 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 18, paddingHorizontal: 16 },
  input: { flex: 1, fontSize: 17, fontFamily: F.semibold, paddingVertical: 16 },
  photoRow: { flexDirection: 'row', gap: 12, marginTop: 16 },

  amountCard: { alignItems: 'center', borderRadius: 28, borderWidth: 1.5, paddingVertical: 26, paddingHorizontal: 20 },
  amountFor: { fontSize: 14, fontFamily: F.medium, marginTop: 10 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  amountSymbol: { fontSize: 34, fontFamily: F.semibold },
  amountInput: { fontSize: 52, fontFamily: F.bold, letterSpacing: -1.5 },
  ghostInput: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.02, color: 'transparent' },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  quick: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  quickText: { fontSize: 14, fontFamily: F.semibold },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, padding: 14, marginTop: 14 },
  hintText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontFamily: F.regular },

  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 22, borderWidth: 1.5 },
  optionTitle: { fontSize: 17, fontFamily: F.semibold },
  optionSub: { fontSize: 12.5, fontFamily: F.regular, marginTop: 2 },
  optionAmt: { fontSize: 16, fontFamily: F.bold },

  thinking: { paddingVertical: 60, alignItems: 'center' },
  thinkingText: { marginTop: 22, fontSize: 18, fontFamily: F.semibold },
  thinkingSub: { marginTop: 6, fontSize: 13.5, fontFamily: F.regular, textAlign: 'center' },
  planHero: { borderRadius: 28, padding: 22, overflow: 'hidden' },
  planTitle: { color: '#FFF', fontSize: 20, fontFamily: F.bold, letterSpacing: -0.4 },
  planTarget: { color: 'rgba(255,255,255,0.8)', fontSize: 13.5, fontFamily: F.medium, marginTop: 2 },
  planBig: { color: '#FFF', fontSize: 44, fontFamily: F.bold, letterSpacing: -1.5, marginTop: 24 },
  planBigLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontFamily: F.regular },
  planQuote: { color: '#FFF', fontSize: 14.5, fontFamily: F.medium, lineHeight: 21, marginTop: 18, padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  planStats: { flexDirection: 'row', gap: 12, marginTop: 14 },
  planStat: { flex: 1, borderRadius: 22, borderWidth: 1.5, padding: 16, gap: 6 },
  planStatValue: { fontSize: 20, fontFamily: F.bold },
  planStatLabel: { fontSize: 12.5, fontFamily: F.regular },

  bottomBar: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  ctaText: { color: '#FFF', fontSize: 17, fontFamily: F.bold },
});
