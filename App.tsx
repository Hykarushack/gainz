import React, { useEffect, useState, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, Image, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useStore } from './src/store';
import { supabase } from './src/services/supabase';
import AuthScreen from './src/screens/auth/AuthScreen';
import OnboardingNavigator from './src/screens/onboarding/OnboardingNavigator';
import HomeScreen from './src/screens/main/HomeScreen';
import PlanScreen from './src/screens/main/PlanScreen';
import SocialScreen from './src/screens/main/SocialScreen';
import ProfileScreen from './src/screens/main/ProfileScreen';
import PreWorkoutScreen from './src/screens/session/PreWorkoutScreen';
import SessionScreen from './src/screens/session/SessionScreen';
import SessionResultScreen from './src/screens/session/SessionResultScreen';
import { scheduleWorkoutReminder, requestNotificationPermissions } from './src/services/notifications';
import { WorkoutSession } from './src/types';

const Tab = createBottomTabNavigator();

type AppPhase = 'main' | 'preWorkout' | 'session' | 'result';

export default function App() {
  const isOnboarded = useStore((s) => s.isOnboarded);
  const profile = useStore((s) => s.profile);
  const resetSession = useStore((s) => s.resetSession);
  const markSessionDone = useStore((s) => s.markSessionDone);
  const hydrated = useStore((s) => s.hydrated);
  const hydrate = useStore((s) => s.hydrate);
  const storedActiveWorkout = useStore((s) => s.activeWorkout);
  const sessionState = useStore((s) => s.sessionState);
  const startSession = useStore((s) => s.startSession);

  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    hydrate();
    // Vérifie la session Supabase existante
    supabase.auth.getSession().then(({ data }) => {
      setSupabaseUserId(data.session?.user?.id ?? null);
      setAuthChecked(true);
    });
    // Écoute les changements d'auth (login/logout)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUserId(session?.user?.id ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const [appPhase, setAppPhase] = useState<AppPhase>('main');
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | null>(null);
  const [sessionPoints, setSessionPoints] = useState(0);

  const trainingPlan = useStore((s) => s.trainingPlan);
  const isTodayDone = useStore((s) => s.isTodayDone);

  const getTodayWorkout = (): WorkoutSession | null => {
    if (!trainingPlan) return null;
    const todayDow = (new Date().getDay() + 6) % 7;
    return trainingPlan.weeks[0]?.days.find((d) => d.dayOfWeek === todayDow)?.workout ?? null;
  };

  // Ref pour toujours avoir la valeur fraîche de appPhase dans les callbacks async
  const appPhaseRef = useRef(appPhase);
  useEffect(() => { appPhaseRef.current = appPhase; }, [appPhase]);

  // Lecture directe du store (jamais périmée) + state local via ref
  const checkSessionWindow = () => {
    const state = useStore.getState();
    if (!state.isOnboarded || !state.profile || !state.hydrated) return;
    if (appPhaseRef.current !== 'main') return;
    if (state.isTodayDone()) return;
    if (state.activeWorkout) return; // déjà une session en attente

    const plan = state.trainingPlan;
    if (!plan) return;
    const todayDow = (new Date().getDay() + 6) % 7;
    const workout = plan.weeks[0]?.days.find((d: any) => d.dayOfWeek === todayDow)?.workout;
    if (!workout) return;

    const now = new Date();
    const session = new Date();
    session.setHours(state.profile.trainingHour, state.profile.trainingMinute, 0, 0);
    const secondsUntil = Math.floor((session.getTime() - now.getTime()) / 1000);

    const inWindow =
      (secondsUntil >= 0 && secondsUntil <= 30 * 60) ||   // dans les 30min avant
      (secondsUntil < 0 && secondsUntil > -3 * 3600);      // jusqu'à 3h de retard

    if (inWindow) {
      state.startSession(workout);
      setActiveWorkout(workout);
      setAppPhase('preWorkout');
    }
  };

  // Au démarrage : restaurer session en cours OU vérifier la fenêtre
  useEffect(() => {
    if (!hydrated) return;

    // Session en cours → retour direct
    if (storedActiveWorkout) {
      setActiveWorkout(storedActiveWorkout);
      setAppPhase(sessionState.phase === 'active' || sessionState.phase === 'rest' ? 'session' : 'preWorkout');
      return;
    }

    checkSessionWindow();
  }, [hydrated]);

  // Vérification continue : toutes les 30s + quand l'app revient au premier plan
  useEffect(() => {
    if (!hydrated || !isOnboarded) return;

    const interval = setInterval(checkSessionWindow, 30 * 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkSessionWindow();
    });

    return () => { clearInterval(interval); sub.remove(); };
  }, [hydrated, isOnboarded]);

  useEffect(() => {
    if (!isOnboarded || !profile) return;
    (async () => {
      const granted = await requestNotificationPermissions();
      if (granted) {
        await scheduleWorkoutReminder(profile.trainingHour, profile.trainingMinute, profile.trainingDays);
      }
    })();

    // Listener : notif reçue quand l'app est ouverte
    const sub = Notifications.addNotificationReceivedListener((notif) => {
      const type = notif.request.content.data?.type;
      const workout = getTodayWorkout();
      if (!workout) return;
      if (type === 'pre_workout') {
        setActiveWorkout(workout);
        setAppPhase('preWorkout');
      } else if (type === 'workout_start') {
        setActiveWorkout(workout);
        setAppPhase('session');
      }
    });

    // Listener : app ouverte depuis une notif (arrière-plan)
    const subResponse = Notifications.addNotificationResponseReceivedListener((response) => {
      const type = response.notification.request.content.data?.type;
      const workout = getTodayWorkout();
      if (!workout) return;
      if (type === 'pre_workout') { setActiveWorkout(workout); setAppPhase('preWorkout'); }
      else if (type === 'workout_start') { setActiveWorkout(workout); setAppPhase('session'); }
    });

    return () => { sub.remove(); subResponse.remove(); };
  }, [isOnboarded]);

  if (!hydrated || !authChecked) {
    return (
      <>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
          <Image source={require('./assets/logo.png')} style={{ width: 200, height: 90 }} resizeMode="contain" />
          <Text style={{ fontFamily: 'monospace', color: '#444', fontSize: 11, letterSpacing: 2 }}>CHARGEMENT...</Text>
        </View>
      </>
    );
  }

  if (!supabaseUserId) {
    return (
      <>
        <StatusBar style="light" />
        <AuthScreen onAuth={(uid, isNewUser) => {
          setSupabaseUserId(uid);
          // Si l'user existe déjà avec un profil, l'onboarding est déjà fait (géré via isOnboarded du store)
        }} />
      </>
    );
  }

  if (!isOnboarded) {
    return (
      <>
        <StatusBar style="light" />
        <OnboardingNavigator userId={supabaseUserId} />
      </>
    );
  }

  if (appPhase === 'preWorkout' && activeWorkout) {
    return (
      <>
        <StatusBar style="light" />
        <PreWorkoutScreen workout={activeWorkout} onReady={() => setAppPhase('session')} />
      </>
    );
  }

  if (appPhase === 'session' && activeWorkout) {
    return (
      <>
        <StatusBar style="light" />
        <SessionScreen
          workout={activeWorkout}
          onSessionDone={(pts) => { setSessionPoints(pts); markSessionDone(); setAppPhase('result'); }}
        />
      </>
    );
  }

  if (appPhase === 'result') {
    return (
      <>
        <StatusBar style="light" />
        <SessionResultScreen
          pointsEarned={sessionPoints}
          workoutName={activeWorkout?.name}
          onDone={() => { resetSession(); setActiveWorkout(null); setAppPhase('main'); }}
        />
      </>
    );
  }

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: '#ff4500',
          background: '#0a0a0a',
          card: '#111',
          text: '#fff',
          border: '#1a1a1a',
          notification: '#ff4500',
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '900' },
        },
      }}
    >
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: '#0a0a0a', elevation: 0, shadowOpacity: 0 },
          headerTitleStyle: { color: '#fff', fontWeight: '900', fontSize: 18 },
          tabBarStyle: { backgroundColor: '#111', borderTopColor: '#1a1a1a', height: 64, paddingBottom: 8 },
          tabBarActiveTintColor: '#ff4500',
          tabBarInactiveTintColor: '#444',
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
          tabBarIcon: ({ color }) => {
            const icons: Record<string, string> = { Home: '🏠', Plan: '📅', Social: '👥', Profile: '👤' };
            return <Text style={{ fontSize: 20 }}>{icons[route.name] ?? '•'}</Text>;
          },
        })}
      >
        <Tab.Screen name="Home" options={{
            title: "Aujourd'hui",
            headerTitle: () => (
              <Image source={require('./assets/logo.png')} style={{ width: 100, height: 44 }} resizeMode="contain" />
            ),
          }}>
          {() => (
            <HomeScreen
              onStartSession={(workout: WorkoutSession) => {
                setActiveWorkout(workout);
                setAppPhase('preWorkout');
                startSession(workout); // persiste le workout dès le clic
              }}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Plan" options={{ title: 'Programme', headerTitle: 'Mon Programme' }} component={PlanScreen} />
        <Tab.Screen name="Social" options={{ title: 'Social', headerTitle: 'Social' }} component={SocialScreen} />
        <Tab.Screen name="Profile" options={{ title: 'Profil', headerTitle: 'Mon Profil' }} component={ProfileScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
