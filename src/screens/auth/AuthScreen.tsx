import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, Image, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { C } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { useStore } from '../../store';
import { UserProfile } from '../../types';

interface Props {
  onAuth: (userId: string, isNewUser: boolean) => void;
}

export default function AuthScreen({ onAuth }: Props) {
  const setUsername = useStore((s) => s.setUsername);
  const setProfile = useStore((s) => s.setProfile);
  const setTrainingPlan = useStore((s) => s.setTrainingPlan);
  const setNutritionPlan = useStore((s) => s.setNutritionPlan);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const setProfilePhoto = useStore((s) => s.setProfilePhoto);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = async () => {
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        // Vérifie que le username est dispo
        const { data: existing } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', usernameInput.trim())
          .single();
        if (existing) throw new Error('Ce nom d\'utilisateur est déjà pris');

        const { data, error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;

        await supabase.from('profiles').insert({
          id: data.user!.id,
          username: usernameInput.trim(),
          points: 0,
          grade: 'bronze',
        });

        setUsername(usernameInput.trim());
        onAuth(data.user!.id, true);
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        const userId = data.user!.id;

        const [{ data: profile }, { data: planData }, { data: sessions }] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', userId).single(),
          supabase.from('plans').select('*').eq('user_id', userId).order('generated_at', { ascending: false }).limit(1).single(),
          supabase.from('completed_sessions').select('date').eq('user_id', userId),
        ]);

        if (!profile) { onAuth(userId, true); return; }

        // Restaure tout dans le store local
        setUsername(profile.username);
        if (profile.avatar_url) setProfilePhoto(profile.avatar_url);

        const restoredProfile: UserProfile = {
          id: userId,
          weight: profile.weight ?? 80,
          height: profile.height ?? 175,
          age: profile.age ?? 25,
          metabolism: profile.metabolism ?? 'normal',
          goal: profile.goal ?? 'maintain',
          trainingDays: profile.training_days ?? [],
          trainingHour: profile.training_hour ?? 8,
          trainingMinute: profile.training_minute ?? 0,
          cheatMealsPerWeek: profile.cheat_meals_per_week ?? 1,
          monthlyFoodBudget: profile.monthly_food_budget ?? 300,
          points: profile.points ?? 0,
          grade: profile.grade ?? 'bronze',
        };
        setProfile(restoredProfile);

        if (planData?.training_plan) setTrainingPlan(planData.training_plan);
        if (planData?.nutrition_plan) setNutritionPlan(planData.nutrition_plan);
        if (sessions?.length) {
          // Les dates de séances sont déjà dans le store via hydrate,
          // on fusionne avec celles de Supabase
          const dates = sessions.map((s: any) => s.date as string);
          useStore.setState((st) => ({
            completedSessionDates: [...new Set([...st.completedSessionDates, ...dates])],
          }));
        }

        if (planData?.training_plan) setOnboarded();

        onAuth(userId, !planData?.training_plan);
      }
    } catch (e: any) {
      setError(e.message ?? 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const valid = email.includes('@') && password.length >= 6 && (mode === 'login' || usernameInput.trim().length >= 3);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
        <View style={styles.container}>
          <View style={styles.logoSection}>
            <Image source={require('../../../assets/tibo.png')} style={styles.tiboAvatar} />
            <Image source={require('../../../assets/logo.png')} style={styles.appLogo} resizeMode="contain" />
            <Text style={styles.tagline}>Ton coach IA de musculation</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tab, mode === 'login' && styles.tabActive]}
                onPress={() => { setMode('login'); setError(''); }}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Connexion</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, mode === 'register' && styles.tabActive]}
                onPress={() => { setMode('register'); setError(''); }}
              >
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>Créer un compte</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputs}>
              {mode === 'register' && (
                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>NOM D'UTILISATEUR</Text>
                  <TextInput
                    style={styles.input}
                    value={usernameInput}
                    onChangeText={(t) => setUsernameInput(t.replace(/\s/g, ''))}
                    placeholder="ex: tibo_lifting"
                    placeholderTextColor={C.textDim}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={30}
                  />
                  <Text style={styles.inputHint}>3 caractères minimum, pas d'espaces</Text>
                </View>
              )}
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>EMAIL</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="toi@mail.com"
                  placeholderTextColor={C.textDim}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>MOT DE PASSE</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="6 caractères minimum"
                  placeholderTextColor={C.textDim}
                  secureTextEntry
                />
              </View>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>

          <TouchableOpacity
            style={[styles.btn, (!valid || loading) && styles.btnDisabled]}
            disabled={!valid || loading}
            onPress={handle}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={C.white} />
              : <Text style={styles.btnText}>{mode === 'login' ? 'Se connecter →' : 'Créer mon compte →'}</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  kav: { flex: 1 },
  container: { flex: 1, padding: 24, justifyContent: 'space-between', paddingTop: 48, paddingBottom: 40 },
  logoSection: { alignItems: 'center', gap: 12 },
  tiboAvatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: C.primary },
  appLogo: { width: 180, height: 80 },
  tagline: { fontSize: 14, color: C.textSub },
  card: { backgroundColor: C.bgCard, borderRadius: 24, padding: 22, gap: 20, borderWidth: 1, borderColor: C.border },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, padding: 10, borderRadius: 12, alignItems: 'center', backgroundColor: C.bg },
  tabActive: { backgroundColor: C.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: C.textSub },
  tabTextActive: { color: C.white },
  inputs: { gap: 14 },
  inputWrap: { gap: 6 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: C.primary, letterSpacing: 2 },
  input: { backgroundColor: C.bg, color: C.white, borderRadius: 14, padding: 16, fontSize: 15, borderWidth: 1, borderColor: C.border },
  inputHint: { fontSize: 11, color: C.textDim },
  error: { fontSize: 13, color: '#ef4444', textAlign: 'center' },
  btn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 16, fontWeight: '900', color: C.white },
});
