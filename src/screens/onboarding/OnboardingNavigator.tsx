import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Animated, Image } from 'react-native';
import { useStore } from '../../store';
import { UserProfile } from '../../types';
import { C } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import Step1Profile from './Step1Profile';
import Step2Schedule from './Step2Schedule';
import Step3Budget from './Step3Budget';
import Step4Generate from './Step4Generate';

type Step = 'apikey' | 'profile' | 'schedule' | 'budget' | 'generate';

interface Props {
  userId: string;
}

export default function OnboardingNavigator({ userId }: Props) {
  const [step, setStep] = useState<Step>('apikey');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [partial, setPartial] = useState<Partial<UserProfile>>({});
  const setApiKey = useStore((s) => s.setApiKey);
  const setProfile = useStore((s) => s.setProfile);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const setTrainingPlan = useStore((s) => s.setTrainingPlan);
  const setNutritionPlan = useStore((s) => s.setNutritionPlan);
  const apiKey = useStore((s) => s.apiKey);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const handleDone = async (fullProfile: UserProfile, trainingPlan: any, nutritionPlan: any) => {
    setProfile(fullProfile);

    const { error: profileError } = await supabase.from('profiles').upsert({
      id: userId,
      weight: fullProfile.weight,
      height: fullProfile.height,
      age: fullProfile.age,
      metabolism: fullProfile.metabolism,
      goal: fullProfile.goal,
      training_days: fullProfile.trainingDays,
      training_hour: fullProfile.trainingHour,
      training_minute: fullProfile.trainingMinute,
      cheat_meals_per_week: fullProfile.cheatMealsPerWeek,
      monthly_food_budget: fullProfile.monthlyFoodBudget,
      points: fullProfile.points,
      grade: fullProfile.grade,
    });
    if (profileError) { console.error('Profile save error:', profileError); }

    const { error: planError } = await supabase.from('plans').upsert({
      user_id: userId,
      training_plan: trainingPlan,
      nutrition_plan: nutritionPlan,
    });
    if (planError) { console.error('Plan save error:', planError); }

    setOnboarded();
  };

  if (step === 'apikey') {
    return (
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
          <View style={styles.logoSection}>
            <Image source={require('../../../assets/tibo.png')} style={styles.tiboAvatar} />
            <Image source={require('../../../assets/logo.png')} style={styles.appLogo} resizeMode="contain" />
            <Text style={styles.appTagline}>Ton coach IA de musculation</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Clé API DeepSeek</Text>
            <Text style={styles.cardSub}>
              Entre ta clé API DeepSeek pour générer ton programme personnalisé sur mesure.
            </Text>
            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>CLÉ API DEEPSEEK</Text>
              <TextInput
                style={styles.input}
                value={apiKeyInput}
                onChangeText={setApiKeyInput}
                placeholder="sk-..."
                placeholderTextColor={C.textDim}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.inputHint}>👉 platform.deepseek.com → API Keys</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.btn, !apiKeyInput && styles.btnDisabled]}
            disabled={!apiKeyInput}
            onPress={() => { setApiKey(apiKeyInput); setStep('profile'); }}
            activeOpacity={0.85}
          >
            <Text style={styles.btnText}>Commencer →</Text>
          </TouchableOpacity>
        </Animated.View>
      </SafeAreaView>
    );
  }

  if (step === 'profile') return <Step1Profile onNext={(d) => { setPartial((p) => ({ ...p, ...d })); setStep('schedule'); }} />;
  if (step === 'schedule') return <Step2Schedule onNext={(d) => { setPartial((p) => ({ ...p, ...d })); setStep('budget'); }} />;
  if (step === 'budget') return <Step3Budget onNext={(d) => { setPartial((p) => ({ ...p, ...d })); setStep('generate'); }} />;
  if (step === 'generate') {
    const fullProfile: UserProfile = { id: userId, points: 0, grade: 'bronze', ...partial } as UserProfile;
    return (
      <Step4Generate
        profile={fullProfile}
        apiKey={apiKey!}
        onDone={(trainingPlan, nutritionPlan) => handleDone(fullProfile, trainingPlan, nutritionPlan)}
        onError={() => setStep('budget')}
      />
    );
  }
  return null;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, padding: 24, justifyContent: 'space-between', paddingTop: 48, paddingBottom: 40 },
  logoSection: { alignItems: 'center', gap: 12 },
  tiboAvatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: C.primary },
  appLogo: { width: 180, height: 80 },
  appTagline: { fontSize: 14, color: C.textSub },
  card: { backgroundColor: C.bgCard, borderRadius: 24, padding: 22, gap: 16, borderWidth: 1, borderColor: C.border },
  cardTitle: { fontSize: 20, fontWeight: '900', color: C.white },
  cardSub: { fontSize: 14, color: C.textSub, lineHeight: 20 },
  inputWrap: { gap: 8 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: C.primary, letterSpacing: 2 },
  input: { backgroundColor: C.bg, color: C.white, borderRadius: 14, padding: 16, fontSize: 15, borderWidth: 1, borderColor: C.border },
  inputHint: { fontSize: 12, color: C.textDim },
  btn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 16, fontWeight: '900', color: C.white, letterSpacing: 0.5 },
});
