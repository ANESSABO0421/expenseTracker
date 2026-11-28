import { F } from '../theme/fonts';
import Button3D from '../components/ui/Button3D';
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, StyleSheet, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSpring, withRepeat, withTiming } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useStore } from '../store/useStore';
import { api } from '../utils/api';
import { parseSpokenTransaction } from '../utils/nlpParser';
import { toBaseAmount } from '../utils/formatCurrency';
import { useTheme, brand, radius, shadow, CURRENCY_SYMBOLS } from '../theme';
import { QUICK_CATEGORIES, categoryMeta } from '../theme/categories';
import { PressableScale, IconButton, PrimaryButton } from '../components/ui';

const { width } = Dimensions.get('window');
const TOGGLE_W = width - 40;
const TILE_W = (width - 40 - 30) / 4;
const PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];

export default function AddTransactionScreen({ navigation, route }: any) {
  const { user, addTransaction, isLoading, currency, enableConversion, exchangeRates } = useStore();
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const initialAction = route?.params?.action as 'scan' | 'voice' | undefined;

  const [type, setType] = useState<'expense' | 'income'>(route?.params?.type ?? 'expense');
  const [amount, setAmount] = useState('');
  const [keyW, setKeyW] = useState(0);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [isScanning, setIsScanning] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);

  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency;
  const isExpense = type === 'expense';
  const accent = isExpense ? brand.expense : brand.income;

  // Sliding toggle
  const slide = useSharedValue(isExpense ? 0 : 1);
  useEffect(() => { slide.value = withSpring(isExpense ? 0 : 1, { damping: 18, stiffness: 180 }); }, [isExpense]);
  const sliderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.value * ((TOGGLE_W - 8) / 2) }],
  }));

  // Recording pulse
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = isRecording ? withRepeat(withTiming(1.25, { duration: 700 }), -1, true) : withTiming(1);
  }, [isRecording]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript;
    if (transcript) {
      const { amount: a, category: cat, description: d } = parseSpokenTransaction(transcript);
      setAmount(a); setCategory(cat); setDescription(d);
      Toast.show({ type: 'success', text1: 'Voice recognized', text2: 'Transaction details extracted!' });
    }
    setIsRecording(false); setIsProcessingVoice(false);
  });
  useSpeechRecognitionEvent('error', () => {
    setIsRecording(false); setIsProcessingVoice(false);
    Toast.show({ type: 'error', text1: 'Recognition failed', text2: 'Please try speaking again.' });
  });
  useSpeechRecognitionEvent('end', () => { setIsRecording(false); setIsProcessingVoice(false); });

  // Launched from a Home quick action
  useEffect(() => {
    if (!initialAction) return;
    const id = setTimeout(() => (initialAction === 'scan' ? handleScanReceipt() : toggleRecording()), 450);
    return () => clearTimeout(id);
  }, []);

  const handleSave = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Toast.show({ type: 'error', text1: 'Invalid amount', text2: 'Please enter a valid number.' });
      return;
    }
    if (!category.trim()) {
      Toast.show({ type: 'error', text1: 'Pick a category', text2: 'Choose one below or type your own.' });
      return;
    }
    if (user?._id) {
      // Typed in the display currency; stored in the base currency
      const stored = toBaseAmount(Number(amount), currency, enableConversion ? exchangeRates : null);
      await addTransaction({ user: user._id, amount: stored, type, category: category.trim(), description, receiptUrl });
      Toast.show({ type: 'success', text1: 'Saved!', text2: `${isExpense ? 'Expense' : 'Income'} of ${currencySymbol}${amount} added.` });
      navigation.goBack();
    }
  };

  const processImageResult = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets[0]?.base64) return;
    setIsScanning(true);
    try {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      const response = await api.post(`/scan-receipt`, { base64Image });
      const data = response.data;
      if (!data.success) throw new Error(data.message || 'Server error during receipt scan');

      const { receiptUrl: url, amount: a, category: cat, description: d } = data.data;
      if (url) setReceiptUrl(url);
      if (a) setAmount(String(a));
      if (cat) setCategory(cat);
      if (d) setDescription(d);
      setType('expense');
      Toast.show({ type: 'success', text1: 'Receipt scanned', text2: `Extracted: ${cat} — ${currencySymbol}${a}` });
    } catch (err: any) {
      Toast.show({
        type: 'error', text1: 'Scan failed',
        text2: err?.response?.data?.message || err.message || 'Could not read the receipt. Please try again.',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanReceipt = () => {
    Alert.alert('Scan receipt', 'Choose a source', [
      {
        text: 'Take Photo',
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') {
            Toast.show({ type: 'error', text1: 'Permission denied', text2: 'Camera access is required.' });
            return;
          }
          processImageResult(await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.6, base64: true }));
        },
      },
      {
        text: 'Choose from Gallery',
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Toast.show({ type: 'error', text1: 'Permission denied', text2: 'Gallery access is required.' });
            return;
          }
          processImageResult(await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 0.6, base64: true }));
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const toggleRecording = async () => {
    try {
      if (isRecording) {
        ExpoSpeechRecognitionModule.stop();
        setIsRecording(false); setIsProcessingVoice(true);
      } else {
        const { status } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (status !== 'granted') return;
        ExpoSpeechRecognitionModule.start({ lang: 'en-US', interimResults: false });
        setIsRecording(true);
      }
    } catch {
      setIsRecording(false); setIsProcessingVoice(false);
    }
  };

  const pressKey = (k: string) => setAmount(prev => {
    if (k === 'del') return prev.slice(0, -1);
    if (k === '.') return prev.includes('.') ? prev : `${prev || '0'}.`;
    const next = prev === '0' ? k : prev + k;
    // At most nine whole digits and two decimals
    return /^\d{0,9}(\.\d{0,2})?$/.test(next) ? next : prev;
  });

  const switchType = (t: 'expense' | 'income') => {
    if (t === type) return;
    setType(t);
    if (category && !QUICK_CATEGORIES[t].includes(category)) setCategory('');
  };

  const isCustomCategory = !!category && !QUICK_CATEGORIES[type].includes(category);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#5B0899' }]} edges={['top']}>
      <LinearGradient colors={['#9A2BE6', '#5B0899']} style={StyleSheet.absoluteFill} />
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <IconButton icon="close" onPress={() => navigation.goBack()} />
          <Text style={[styles.headerTitle, { color: '#FFF' }]}>New transaction</Text>
          <View style={{ width: 42 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          {/* Type toggle */}
          <View style={[styles.toggle, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
            <Animated.View style={[styles.toggleSlider, sliderStyle]} />
            {(['expense', 'income'] as const).map(t => {
              const active = t === type;
              return (
                <PressableScale key={t} onPress={() => switchType(t)} style={styles.toggleBtn} scaleTo={0.97}>
                  <Ionicons name={t === 'expense' ? 'arrow-up' : 'arrow-down'} size={16} color={active ? brand.primaryDeep : 'rgba(255,255,255,0.75)'} />
                  <Text style={[styles.toggleText, { color: active ? brand.primaryDeep : 'rgba(255,255,255,0.75)' }]}>
                    {t === 'expense' ? 'Expense' : 'Income'}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          {/* Amount */}
          <View style={styles.amountBlock}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <Text style={[styles.amountCur, { color: amount ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.45)' }]}>{currencySymbol}</Text>
              {(amount || '0').split('').map((ch, i) => (
                <Animated.Text key={i + ch} entering={FadeInDown.springify().damping(13).stiffness(260)} exiting={FadeOut.duration(90)}
                  style={[styles.amountValue, { color: amount ? '#FFF' : 'rgba(255,255,255,0.45)' }]}>{ch}</Animated.Text>
              ))}
            </View>
          </View>
          <View style={[styles.sheet, { backgroundColor: c.bg }]}>
          <View style={styles.pad}>
            {PAD_KEYS.map(k => (
              <View key={k} style={styles.keyCell} onLayout={e => setKeyW(e.nativeEvent.layout.width - 10)}>
                {keyW > 0 && (
                  <Button3D
                    onPress={() => pressKey(k)}
                    onLongPress={k === 'del' ? () => setAmount('') : undefined}
                    tone={k === 'del' ? 'violet' : isDark ? 'dark' : 'light'}
                    depth={4}
                    shape={{ width: keyW, height: 54, borderRadius: 18 }}
                    accessibilityRole="button"
                    accessibilityLabel={k === 'del' ? 'Delete' : k}
                  >
                    {k === 'del'
                      ? <Ionicons name="backspace-outline" size={24} color="#FFF" />
                      : <Text style={[styles.keyText, { color: c.text }]}>{k}</Text>}
                  </Button3D>
                )}
              </View>
            ))}
          </View>

          {/* AI helpers */}
          <View style={styles.aiRow}>
            <PressableScale
              onPress={toggleRecording}
              disabled={isProcessingVoice || isScanning}
              style={[styles.aiBtn, { backgroundColor: isRecording ? c.expenseSoft : c.surface, borderColor: isRecording ? brand.expense : c.border }]}
            >
              <Animated.View style={[styles.aiIcon, { backgroundColor: isRecording ? brand.expense : 'rgba(122,90,248,0.14)' }, pulseStyle]}>
                {isProcessingVoice
                  ? <ActivityIndicator size="small" color="#7A5AF8" />
                  : <Ionicons name={isRecording ? 'stop' : 'mic'} size={18} color={isRecording ? '#FFF' : '#7A5AF8'} />}
              </Animated.View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.aiTitle, { color: isRecording ? brand.expense : c.text }]}>
                  {isRecording ? 'Listening…' : 'Say it'}
                </Text>
                <Text style={[styles.aiSub, { color: c.textSecondary }]} numberOfLines={1}>
                  {isRecording ? 'Tap to stop' : '"$12 on lunch"'}
                </Text>
              </View>
            </PressableScale>

            <PressableScale
              onPress={handleScanReceipt}
              disabled={isScanning || isProcessingVoice}
              style={[styles.aiBtn, { backgroundColor: c.surface, borderColor: receiptUrl ? brand.income : c.border }]}
            >
              <View style={[styles.aiIcon, { backgroundColor: 'rgba(46,144,250,0.14)' }]}>
                {isScanning
                  ? <ActivityIndicator size="small" color="#2E90FA" />
                  : <Ionicons name={receiptUrl ? 'checkmark' : 'scan'} size={18} color={receiptUrl ? brand.income : '#2E90FA'} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.aiTitle, { color: c.text }]}>{isScanning ? 'Reading…' : receiptUrl ? 'Attached' : 'Scan bill'}</Text>
                <Text style={[styles.aiSub, { color: c.textSecondary }]} numberOfLines={1}>AI auto-fill</Text>
              </View>
            </PressableScale>
          </View>

          {/* Categories */}
          <Text style={[styles.sectionLabel, { color: c.text }]}>Category</Text>
          <View style={styles.grid}>
            {QUICK_CATEGORIES[type].map(cat => {
              const meta = categoryMeta(cat);
              const active = category === cat;
              return (
                <PressableScale
                  key={cat}
                  onPress={() => setCategory(cat)}
                  scaleTo={0.92}
                  style={[
                    styles.tile,
                    { backgroundColor: active ? meta.color + '14' : c.surface, borderColor: active ? meta.color : c.border },
                  ]}
                >
                  <View style={[styles.tileIcon, { backgroundColor: active ? meta.color : meta.color + '1A' }]}>
                    <Ionicons name={meta.icon} size={20} color={active ? '#FFF' : meta.color} />
                  </View>
                  <Text style={[styles.tileText, { color: active ? c.text : c.textSecondary }]} numberOfLines={1}>{cat}</Text>
                  {active && (
                    <Animated.View entering={FadeIn.duration(150)} style={[styles.tileCheck, { backgroundColor: meta.color, borderColor: c.bg }]}>
                      <Ionicons name="checkmark" size={10} color="#FFF" />
                    </Animated.View>
                  )}
                </PressableScale>
              );
            })}
          </View>

          {/* Details */}
          <View style={[styles.fields, { backgroundColor: c.surface }]}>
            <View style={styles.field}>
              <Ionicons name="pricetag-outline" size={18} color={isCustomCategory ? brand.primary : c.textTertiary} />
              <TextInput
                value={isCustomCategory ? category : ''}
                onChangeText={setCategory}
                placeholder="Or type a custom category"
                placeholderTextColor={c.textTertiary}
                style={[styles.fieldInput, { color: c.text }]}
              />
            </View>
            <View style={[styles.fieldDivider, { backgroundColor: c.divider }]} />
            <View style={styles.field}>
              <Ionicons name="create-outline" size={18} color={c.textTertiary} />
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Add a note (optional)"
                placeholderTextColor={c.textTertiary}
                style={[styles.fieldInput, { color: c.text }]}
                multiline
              />
            </View>
          </View>
          </View>
        </ScrollView>

        {/* Sticky checkout-style bar */}
        <View style={[styles.bottomBar, { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 14) }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.barMeta, { color: c.textSecondary }]} numberOfLines={1}>
              {isExpense ? 'Expense' : 'Income'}{category ? ` · ${category}` : ''}
            </Text>
            <Text style={[styles.barAmount, { color: c.text }]} numberOfLines={1}>
              {currencySymbol}{amount || '0'}
            </Text>
          </View>
          <Button3D tone="violet" depth={5} disabled={isLoading} onPress={handleSave} shape={{ width: 160, height: 56, borderRadius: 28 }}
            contentStyle={{ flexDirection: 'row', gap: 8 }} accessibilityRole="button" accessibilityLabel="Save">
            {isLoading ? <ActivityIndicator color="#FFF" /> : <>
              <Ionicons name="checkmark" size={20} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 17, fontFamily: F.bold }}>Save</Text>
            </>}
          </Button3D>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  headerTitle: { fontSize: 17, fontFamily: F.heavy },

  toggle: { flexDirection: 'row', marginHorizontal: 20, borderRadius: 16, padding: 4 },
  toggleSlider: { position: 'absolute', top: 4, bottom: 4, left: 4, width: (TOGGLE_W - 8) / 2, borderRadius: 999, backgroundColor: '#FFF' },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  toggleText: { fontSize: 15, fontFamily: F.heavy },

  amountBlock: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 28, paddingBottom: 30 },
  amountValue: { fontSize: 72, fontFamily: F.bold, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  sheet: { flex: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingTop: 18, paddingBottom: 24 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 },
  keyCell: { width: "33.333%", paddingHorizontal: 5, paddingVertical: 4, alignItems: "center" },
  key: { height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 26, fontFamily: F.semibold },
  amountCur: { fontSize: 40, fontFamily: F.semibold, marginBottom: 12, marginRight: 4 },

  aiRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 22 },
  aiBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1 },
  aiIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aiTitle: { fontSize: 14.5, fontFamily: F.heavy },
  aiSub: { fontSize: 12, fontFamily: F.medium, marginTop: 1 },

  sectionLabel: { fontSize: 16, fontFamily: F.heavy, paddingHorizontal: 20, marginTop: 26, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20 },
  tile: { width: TILE_W, alignItems: 'center', paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, gap: 7 },
  tileIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontSize: 11.5, fontFamily: F.bold, paddingHorizontal: 2 },
  tileCheck: { position: 'absolute', top: -5, right: -5, width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },

  fields: { marginHorizontal: 20, marginTop: 16, borderRadius: radius.lg },
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 54 },
  fieldInput: { flex: 1, fontSize: 15, fontFamily: F.semibold, paddingVertical: 14 },
  fieldDivider: { height: StyleSheet.hairlineWidth, marginLeft: 46 },

  bottomBar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  barMeta: { fontSize: 12.5, fontFamily: F.bold },
  barAmount: { fontSize: 22, fontFamily: F.heavy, letterSpacing: -0.5, marginTop: 1 },
});
