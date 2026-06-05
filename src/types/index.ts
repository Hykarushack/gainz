export type Goal = 'bulk' | 'cut' | 'maintain' | 'strength';
export type Metabolism = 'slow' | 'normal' | 'fast';
export type Grade = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface UserProfile {
  id: string;
  weight: number; // kg
  height: number; // cm
  age: number;
  metabolism: Metabolism;
  goal: Goal;
  trainingDays: number[]; // 0=Mon..6=Sun
  trainingHour: number; // 0-23
  trainingMinute: number; // 0 or 30
  cheatMealsPerWeek: number;
  monthlyFoodBudget: number; // €
  points: number;
  grade: Grade;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: string; // "8-12" or "10" or "failure"
  restSeconds: number;
  muscleGroup: string;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  dayOfWeek: number;
  weekNumber: number; // 1-26 (6 months)
  name: string;
  exercises: Exercise[];
  durationMinutes: number;
}

export interface Meal {
  name: string;
  calories: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  ingredients: string[];
  instructions: string;
  estimatedCost: number; // €
  isCheatMeal?: boolean;
}

export interface DayPlan {
  dayOfWeek: number;
  meals: Meal[];
  workout?: WorkoutSession;
}

export interface WeekPlan {
  weekNumber: number;
  days: DayPlan[];
}

export interface TrainingPlan {
  weeks: WeekPlan[];
  generatedAt: string;
}

export interface NutritionPlan {
  weeklyMeals: DayPlan[]; // semaine 1 (compat)
  weeks?: DayPlan[][]; // 4 semaines différentes
  generatedAt: string;
}

export interface SessionState {
  phase: 'idle' | 'warmup' | 'active' | 'rest' | 'completed';
  currentExerciseIndex: number;
  currentSetIndex: number;
  startedAt?: string;
  completedSets: { exerciseIndex: number; setIndex: number; completedAt: string }[];
}

export interface Friend {
  id: string;
  username: string;
  grade: Grade;
  points: number;
  avatarUrl?: string;
}

export interface Message {
  id: string;
  fromId: string;
  toId: string;
  content: string;
  imageUrl?: string;
  sentAt: string;
  isMonthlyRecap?: boolean;
}

export type MealDayStatus = 'done' | 'skipped';

export interface MealRecord {
  date: string; // YYYY-MM-DD
  status: MealDayStatus;
}

export type PostVisibility = 'public' | 'friends';

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  visibility: PostVisibility;
  likes: string[]; // user IDs
  createdAt: string;
  workoutTag?: string; // nom de la séance si lié à un entraînement
}
