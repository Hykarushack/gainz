import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { UserProfile, TrainingPlan, NutritionPlan, SessionState, Friend, Message, Post, MealRecord, MealDayStatus } from '../types';

const STORAGE_KEY = 'gainz_store_v1';
const SESSION_KEY = 'gainz_active_session';

interface AppStore {
  apiKey: string | null;
  username: string | null;
  profile: UserProfile | null;
  trainingPlan: TrainingPlan | null;
  nutritionPlan: NutritionPlan | null;
  isOnboarded: boolean;
  sessionState: SessionState;
  activeWorkout: any | null;
  completedSessionDates: string[];
  mealRecords: MealRecord[];
  profilePhotoUri: string | null;
  friends: Friend[];
  messages: Message[];
  posts: Post[];
  hydrated: boolean;

  setApiKey: (key: string) => void;
  setUsername: (username: string) => void;
  setProfile: (profile: UserProfile) => void;
  setTrainingPlan: (plan: TrainingPlan) => void;
  setNutritionPlan: (plan: NutritionPlan) => void;
  setOnboarded: () => void;
  updateSessionState: (state: Partial<SessionState>) => void;
  resetSession: () => void;
  startSession: (workout: any) => void;
  addPoints: (pts: number) => void;
  markSessionDone: () => void;
  isTodayDone: () => boolean;
  logMealDay: (status: MealDayStatus) => void;
  getTodayMealStatus: () => MealDayStatus | null;
  setProfilePhoto: (uri: string) => void;
  addFriend: (friend: Friend) => void;
  addMessage: (msg: Message) => void;
  addPost: (post: Post) => void;
  deletePost: (postId: string) => void;
  toggleLike: (postId: string) => void;
  hydrate: () => Promise<void>;
}

const defaultSessionState: SessionState = {
  phase: 'idle',
  currentExerciseIndex: 0,
  currentSetIndex: 0,
  completedSets: [],
};

// Sauvegarde les données importantes dans AsyncStorage
async function persist(state: Partial<AppStore>) {
  const toSave = {
    apiKey: state.apiKey,
    username: state.username,
    profile: state.profile,
    trainingPlan: state.trainingPlan,
    nutritionPlan: state.nutritionPlan,
    isOnboarded: state.isOnboarded,
    completedSessionDates: state.completedSessionDates,
    profilePhotoUri: state.profilePhotoUri,
    mealRecords: state.mealRecords,
    friends: state.friends,
    messages: state.messages,
    posts: state.posts,
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

export const useStore = create<AppStore>((set, get) => ({
  apiKey: null,
  username: null,
  profile: null,
  trainingPlan: null,
  nutritionPlan: null,
  isOnboarded: false,
  sessionState: defaultSessionState,
  activeWorkout: null,
  completedSessionDates: [],
  mealRecords: [],
  profilePhotoUri: null,
  friends: [],
  messages: [],
  posts: [],
  hydrated: false,

  hydrate: async () => {
    try {
      const [raw, sessionRaw] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(SESSION_KEY),
      ]);
      const saved = raw ? JSON.parse(raw) : {};
      const savedSession = sessionRaw ? JSON.parse(sessionRaw) : null;
      let restoredSessionState = defaultSessionState;
      if (savedSession?.sessionState?.phase) {
        const phase = savedSession.sessionState.phase;
        if (phase !== 'completed' && phase !== 'idle') {
          restoredSessionState = {
            ...savedSession.sessionState,
            // Si le timer de repos était en cours, on repasse en active (timer perdu au redémarrage)
            phase: phase === 'rest' ? 'active' : phase,
          };
        }
      }
      set({
        ...saved,
        hydrated: true,
        sessionState: restoredSessionState,
        activeWorkout: savedSession?.activeWorkout ?? null,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setApiKey: (key) => {
    set({ apiKey: key });
    persist(get());
  },
  setUsername: (username) => {
    set({ username });
    persist(get());
  },
  setProfile: (profile) => {
    set({ profile });
    persist(get());
  },
  setTrainingPlan: (plan) => {
    set({ trainingPlan: plan });
    persist(get());
  },
  setNutritionPlan: (plan) => {
    set({ nutritionPlan: plan });
    persist(get());
  },
  setOnboarded: () => {
    set({ isOnboarded: true });
    persist(get());
  },
  // Sauvegarde le workout sélectionné (avant même de commencer)
  startSession: (workout) => {
    set({ activeWorkout: workout });
    AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ activeWorkout: workout, sessionState: defaultSessionState }));
  },
  updateSessionState: (state) => {
    set((s) => {
      const newSession = { ...s.sessionState, ...state };
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ activeWorkout: s.activeWorkout, sessionState: newSession }));
      return { sessionState: newSession };
    });
  },
  resetSession: () => {
    set({ sessionState: defaultSessionState, activeWorkout: null });
    AsyncStorage.removeItem(SESSION_KEY);
  },
  addPoints: (pts) => {
    set((s) => {
      if (!s.profile) return {};
      return { profile: { ...s.profile, points: s.profile.points + pts } };
    });
    persist(get());
  },
  markSessionDone: () => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    set((s) => ({ completedSessionDates: [...s.completedSessionDates.filter(x => x !== today), today] }));
    persist(get());
    const userId = get().profile?.id;
    if (userId) supabase.from('completed_sessions').upsert({ user_id: userId, date: today }).then(() => {});
  },
  isTodayDone: () => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return get().completedSessionDates.includes(today);
  },
  logMealDay: (status) => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    set((s) => ({
      mealRecords: [
        ...s.mealRecords.filter((r) => r.date !== today),
        { date: today, status },
      ],
    }));
    persist(get());
  },
  getTodayMealStatus: () => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return get().mealRecords.find((r) => r.date === today)?.status ?? null;
  },
  setProfilePhoto: (uri) => {
    set({ profilePhotoUri: uri });
    persist(get());
  },
  addFriend: (friend) => {
    set((s) => ({ friends: [...s.friends, friend] }));
    persist(get());
  },
  addPost: (post) => {
    set((s) => ({ posts: [post, ...s.posts] }));
    persist(get());
  },
  deletePost: (postId) => {
    set((s) => ({ posts: s.posts.filter((p) => p.id !== postId) }));
    persist(get());
  },
  toggleLike: (postId) => {
    const userId = get().profile?.id ?? 'me';
    set((s) => ({
      posts: s.posts.map((p) =>
        p.id === postId
          ? { ...p, likes: p.likes.includes(userId) ? p.likes.filter((id) => id !== userId) : [...p.likes, userId] }
          : p
      ),
    }));
    persist(get());
  },
  addMessage: (msg) => {
    set((s) => ({ messages: [...s.messages, msg] }));
    persist(get());
  },
}));
