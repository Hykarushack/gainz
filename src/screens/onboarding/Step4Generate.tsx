import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Animated, Image, TouchableOpacity } from 'react-native';
import { UserProfile } from '../../types';
import { generateTrainingPlan, generateNutritionPlan } from '../../services/llm';
import { useStore } from '../../store';
import { C } from '../../constants/theme';

interface Props {
  profile: UserProfile;
  apiKey: string;
  onDone: (trainingPlan: any, nutritionPlan: any) => void;
  onError: (err: string) => void;
}

const STEPS = [
  { label: 'Analyse du profil', emoji: '👤' },
  { label: 'Génération plan entraînement', emoji: '💪' },
  { label: 'Nutrition — Semaine 1', emoji: '🥗' },
  { label: 'Nutrition — Semaine 2', emoji: '🥗' },
  { label: 'Nutrition — Semaine 3', emoji: '🥗' },
  { label: 'Nutrition — Semaine 4', emoji: '🥗' },
  { label: 'Finalisation', emoji: '✨' },
];

export default function Step4Generate({ profile, apiKey, onDone, onError }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const setTrainingPlan = useStore((s) => s.setTrainingPlan);
  const setNutritionPlan = useStore((s) => s.setNutritionPlan);

  const spinAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(spinAnim, { toValue: 1, duration: 1200, useNativeDriver: true })
    ).start();
  }, []);

  const spin = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const goalLabel = { bulk: 'Prise de masse', cut: 'Sèche', strength: 'Force', maintain: 'Maintien' }[profile.goal] ?? '';

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        setCurrentStep(0);
        await new Promise(r => setTimeout(r, 600));

        setCurrentStep(1);
        const training = await generateTrainingPlan(profile, apiKey);
        if (cancelled) return;
        setTrainingPlan(training);

        // Nutrition : 4 semaines avec progression
        setCurrentStep(2);
        const nutrition = await generateNutritionPlan(profile, apiKey, (weekIndex) => {
          if (!cancelled) setCurrentStep(2 + weekIndex);
        });
        if (cancelled) return;
        setNutritionPlan(nutrition);

        setCurrentStep(6);
        await new Promise(r => setTimeout(r, 500));
        if (cancelled) return;

        setDone(true);
        setTimeout(() => onDone(training, nutrition), 1000);
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? 'Erreur inconnue');
        }
      }
    };
    run();
    return () => { cancelled = true; };
  }, [retryCount]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Avatar Tibo animé */}
        <View style={styles.avatarSection}>
          <Animated.View style={[styles.spinRing, { transform: [{ rotate: spin }] }]} />
          <Image source={require('../../../assets/tibo.png')} style={styles.avatar} />
        </View>

        <Text style={styles.title}>
          {done ? 'Programme prêt ! 🎉' : error ? 'Oups...' : 'Génération en cours...'}
        </Text>
        <Text style={styles.sub}>
          {done
            ? 'Ton programme sur mesure est prêt. Let\'s go !'
            : error
              ? error
              : `${profile.weight}kg · ${goalLabel} · ${profile.monthlyFoodBudget}€/mois`}
        </Text>

        {/* Steps */}
        <View style={styles.stepsList}>
          {STEPS.map((step, i) => {
            const isActive = i === currentStep && !done && !error;
            const isDone = (done && true) || i < currentStep;
            const isError = !!error && i === currentStep;
            return (
              <View key={i} style={[styles.stepRow, isActive && styles.stepRowActive]}>
                <View style={[styles.stepIcon, isDone && styles.stepIconDone, isActive && styles.stepIconActive, isError && styles.stepIconError]}>
                  <Text style={styles.stepEmoji}>
                    {isError ? '✕' : isDone ? '✓' : step.emoji}
                  </Text>
                </View>
                <Text style={[styles.stepLabel, isDone && styles.stepLabelDone, isActive && styles.stepLabelActive]}>
                  {step.label}
                </Text>
              </View>
            );
          })}
        </View>

        {error && (
          <View style={styles.errorBtns}>
            <TouchableOpacity style={styles.retryBtn} onPress={() => { setError(null); setCurrentStep(0); setDone(false); setRetryCount(c => c + 1); }}>
              <Text style={styles.retryBtnText}>Réessayer</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backBtn} onPress={() => onError(error)}>
              <Text style={styles.backBtnText}>Retour</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 24 },
  avatarSection: { position: 'relative', width: 110, height: 110, alignItems: 'center', justifyContent: 'center' },
  spinRing: {
    position: 'absolute', width: 110, height: 110, borderRadius: 55,
    borderWidth: 3, borderColor: C.primary,
    borderTopColor: 'transparent', borderRightColor: 'transparent',
  },
  avatar: { width: 90, height: 90, borderRadius: 45 },
  title: { fontSize: 24, fontWeight: '900', color: C.white, textAlign: 'center' },
  sub: { fontSize: 14, color: C.textSub, textAlign: 'center', lineHeight: 20 },
  stepsList: { width: '100%', gap: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.bgCard, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border },
  stepRowActive: { borderColor: C.primary },
  stepIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  stepIconDone: { backgroundColor: '#052010' },
  stepIconActive: { backgroundColor: '#1a0800' },
  stepIconError: { backgroundColor: '#1a0505' },
  stepEmoji: { fontSize: 16 },
  stepLabel: { fontSize: 14, color: C.textDim, flex: 1 },
  stepLabelDone: { color: C.green },
  stepLabelActive: { color: C.white, fontWeight: '700' },
  errorBtns: { flexDirection: 'row', gap: 12, width: '100%' },
  retryBtn: { flex: 1, backgroundColor: C.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  retryBtnText: { fontSize: 15, fontWeight: '800', color: C.white },
  backBtn: { flex: 1, backgroundColor: C.bgCard, borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  backBtnText: { fontSize: 15, fontWeight: '700', color: C.textSub },
});
