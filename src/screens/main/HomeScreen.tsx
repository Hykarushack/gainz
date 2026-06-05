import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { useStore } from '../../store';
import { GRADE_THRESHOLDS } from '../../constants/grades';
import { C } from '../../constants/theme';
import { WorkoutSession, Meal } from '../../types';
import TiboMessage from '../../components/TiboMessage';

function getTodayDayOfWeek() { return (new Date().getDay() + 6) % 7; }
function getWeekNumber(generatedAt: string) {
  const diffDays = Math.floor((Date.now() - new Date(generatedAt).getTime()) / 86400000);
  return Math.min(Math.floor(diffDays / 7) + 1, 26);
}
const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

interface Props { onStartSession: (workout: WorkoutSession) => void; }

export default function HomeScreen({ onStartSession }: Props) {
  const profile = useStore((s) => s.profile);
  const trainingPlan = useStore((s) => s.trainingPlan);
  const nutritionPlan = useStore((s) => s.nutritionPlan);
  const isTodayDone = useStore((s) => s.isTodayDone);
  const logMealDay = useStore((s) => s.logMealDay);
  const mealRecords = useStore((s) => s.mealRecords);

  const todayDow = getTodayDayOfWeek();
  const todayDone = isTodayDone();

  const todayWorkout = useMemo(() => {
    if (!trainingPlan) return null;
    const weekNum = getWeekNumber(trainingPlan.generatedAt);
    const week = trainingPlan.weeks.find((w) => w.weekNumber === weekNum) ?? trainingPlan.weeks[0];
    return week?.days.find((d) => d.dayOfWeek === todayDow)?.workout ?? null;
  }, [trainingPlan, todayDow]);

  const todayMeals = useMemo(() => {
    if (!nutritionPlan) return [];
    // Utiliser les 4 semaines si disponibles, sinon fallback sur weeklyMeals
    if (nutritionPlan.weeks && nutritionPlan.weeks.length > 0) {
      const weekNum = getWeekNumber(nutritionPlan.generatedAt);
      const weekIndex = (weekNum - 1) % nutritionPlan.weeks.length;
      return nutritionPlan.weeks[weekIndex]?.find((d) => d.dayOfWeek === todayDow)?.meals ?? [];
    }
    return nutritionPlan.weeklyMeals.find((d) => d.dayOfWeek === todayDow)?.meals ?? [];
  }, [nutritionPlan, todayDow]);

  const gradeInfo = GRADE_THRESHOLDS.slice().reverse().find((g) => (profile?.points ?? 0) >= g.minPoints);
  const totalCals = todayMeals.reduce((s, m) => s + m.calories, 0);
  const totalProt = todayMeals.reduce((s, m) => s + m.protein, 0);
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayMealStatus = mealRecords.find((r) => r.date === today)?.status ?? null;

  if (!profile) return null;

  const tiboMsg = todayDone
    ? 'Séance faite aujourd\'hui 💪 Récupère bien.'
    : todayWorkout
      ? `${todayWorkout.name} au programme. Lance-toi frère !`
      : 'Jour de repos aujourd\'hui. Profites-en pour récupérer.';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.dayName}>{DAY_NAMES[todayDow]}</Text>
            <Text style={styles.dateSub}>{new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          </View>
          <TouchableOpacity style={styles.gradePill}>
            <Text style={[styles.gradeLabel, { color: gradeInfo?.color ?? C.primary }]}>{gradeInfo?.label}</Text>
            <Text style={styles.gradePoints}>{profile.points} pts</Text>
          </TouchableOpacity>
        </View>

        {/* Tibo message */}
        <View style={styles.section}>
          <TiboMessage message={tiboMsg} size="md" />
        </View>

        {/* Séance du jour */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Séance du jour</Text>
          {todayWorkout ? (
            <View style={styles.workoutCard}>
              <View style={styles.workoutTop}>
                <View style={styles.workoutDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.workoutName}>{todayWorkout.name}</Text>
                  <Text style={styles.workoutMeta}>{todayWorkout.exercises.length} exercices · ~{todayWorkout.durationMinutes} min</Text>
                </View>
                <View style={styles.workoutBadge}>
                  <Text style={styles.workoutBadgeText}>{todayWorkout.exercises.length}</Text>
                  <Text style={styles.workoutBadgeSub}>exos</Text>
                </View>
              </View>

              <View style={styles.exList}>
                {todayWorkout.exercises.map((ex, i) => (
                  <View key={i} style={styles.exRow}>
                    <Text style={styles.exNum}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.exName}>{ex.name}</Text>
                      <Text style={styles.exMeta}>{ex.sets}×{ex.reps} · {ex.restSeconds}s repos</Text>
                    </View>
                    <Text style={styles.exMuscle}>{ex.muscleGroup}</Text>
                  </View>
                ))}
              </View>

              {todayDone ? (
                <View style={styles.doneBtn}>
                  <Text style={styles.doneBtnIcon}>✓</Text>
                  <Text style={styles.doneBtnText}>Séance complétée</Text>
                </View>
              ) : (
                <TouchableOpacity style={styles.startBtn} onPress={() => onStartSession(todayWorkout)} activeOpacity={0.85}>
                  <Text style={styles.startBtnText}>Démarrer la séance</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.restCard}>
              <Text style={styles.restEmoji}>🛌</Text>
              <Text style={styles.restTitle}>Jour de repos</Text>
              <Text style={styles.restSub}>Récupère, dors bien, hydrate-toi.</Text>
            </View>
          )}
        </View>

        {/* Nutrition du jour */}
        {todayMeals.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Repas du jour</Text>
              <Text style={styles.sectionMeta}>{totalCals} kcal · {totalProt}g prot</Text>
            </View>
            <View style={styles.macroRow}>
              <MacroPill label="Calories" value={`${totalCals}`} color={C.primary} />
              <MacroPill label="Protéines" value={`${totalProt}g`} color={C.green} />
              <MacroPill label="Repas" value={`${todayMeals.length}`} color={C.yellow} />
            </View>
            {todayMeals.map((meal, i) => <MealCard key={i} meal={meal} />)}

            {/* Validation journalière */}
            {todayMealStatus === null ? (
              <View style={styles.mealValidation}>
                <Text style={styles.mealValidationTitle}>Tu as respecté tes repas aujourd'hui ?</Text>
                <View style={styles.mealValidationBtns}>
                  <TouchableOpacity style={styles.mealBtnDone} onPress={() => logMealDay('done')} activeOpacity={0.8}>
                    <Text style={styles.mealBtnDoneText}>✓  Oui, tout bon</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.mealBtnSkipped} onPress={() => logMealDay('skipped')} activeOpacity={0.8}>
                    <Text style={styles.mealBtnSkippedText}>✕  Pas respecté</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={[styles.mealStatusBar, todayMealStatus === 'done' ? styles.mealStatusDone : styles.mealStatusSkipped]}>
                <Text style={styles.mealStatusIcon}>{todayMealStatus === 'done' ? '✓' : '✕'}</Text>
                <Text style={styles.mealStatusText}>
                  {todayMealStatus === 'done' ? 'Diète respectée aujourd\'hui' : 'Repas non respectés'}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MacroPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.macroPill, { borderColor: color + '33' }]}>
      <Text style={[styles.macroPillVal, { color }]}>{value}</Text>
      <Text style={styles.macroPillLabel}>{label}</Text>
    </View>
  );
}

function MealCard({ meal }: { meal: Meal }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity style={styles.mealCard} onPress={() => setOpen(x => !x)} activeOpacity={0.8}>
      <View style={styles.mealRow}>
        <View style={[styles.mealDot, { backgroundColor: meal.isCheatMeal ? C.yellow : C.green }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.mealName}>{meal.name}</Text>
          <Text style={styles.mealMeta}>{meal.calories} kcal · {meal.protein}g prot · {meal.carbs}g gluc · {meal.fat}g lip</Text>
        </View>
        <Text style={styles.mealChevron}>{open ? '▲' : '▼'}</Text>
      </View>
      {open && (
        <View style={styles.mealBody}>
          <Text style={styles.mealSub}>Ingrédients</Text>
          {meal.ingredients.map((ing, i) => <Text key={i} style={styles.mealItem}>· {ing}</Text>)}
          <Text style={styles.mealSub}>Préparation</Text>
          <Text style={styles.mealItem}>{meal.instructions}</Text>
          {meal.estimatedCost ? <Text style={styles.mealCost}>~{meal.estimatedCost.toFixed(2)}€</Text> : null}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, paddingTop: 24 },
  dayName: { fontSize: 26, fontWeight: '800', color: C.white, letterSpacing: -0.5 },
  dateSub: { fontSize: 13, color: C.textSub, marginTop: 2 },
  gradePill: { backgroundColor: C.bgCard, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  gradeLabel: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  gradePoints: { fontSize: 11, color: C.textDim, marginTop: 1 },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.white, marginBottom: 12 },
  sectionMeta: { fontSize: 12, color: C.textSub },
  workoutCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.border, gap: 16 },
  workoutTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  workoutDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary },
  workoutName: { fontSize: 17, fontWeight: '800', color: C.white },
  workoutMeta: { fontSize: 12, color: C.textSub, marginTop: 2 },
  workoutBadge: { backgroundColor: C.bg, borderRadius: 12, padding: 10, alignItems: 'center', minWidth: 48 },
  workoutBadgeText: { fontSize: 20, fontWeight: '900', color: C.primary },
  workoutBadgeSub: { fontSize: 10, color: C.textDim },
  exList: { gap: 10 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.bg, textAlign: 'center', lineHeight: 22, fontSize: 11, color: C.textDim, fontWeight: '700' },
  exName: { fontSize: 14, fontWeight: '700', color: C.text },
  exMeta: { fontSize: 11, color: C.textSub, marginTop: 1 },
  exMuscle: { fontSize: 10, color: C.textDim, backgroundColor: C.bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  startBtn: { backgroundColor: C.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  startBtnText: { fontSize: 15, fontWeight: '800', color: C.white, letterSpacing: 0.3 },
  doneBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: '#052010', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: C.green },
  doneBtnIcon: { fontSize: 16, color: C.green },
  doneBtnText: { fontSize: 14, fontWeight: '700', color: C.green },
  restCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 32, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.border },
  restEmoji: { fontSize: 40 },
  restTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  restSub: { fontSize: 13, color: C.textSub },
  macroRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  macroPill: { flex: 1, backgroundColor: C.bgCard, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1 },
  macroPillVal: { fontSize: 18, fontWeight: '900' },
  macroPillLabel: { fontSize: 10, color: C.textSub, marginTop: 2 },
  mealCard: { backgroundColor: C.bgCard, borderRadius: 16, marginBottom: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  mealDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  mealName: { fontSize: 14, fontWeight: '700', color: C.text },
  mealMeta: { fontSize: 11, color: C.textSub, marginTop: 2 },
  mealChevron: { fontSize: 10, color: C.textDim },
  mealBody: { borderTopWidth: 1, borderTopColor: C.border, padding: 14, gap: 4 },
  mealSub: { fontSize: 11, fontWeight: '700', color: C.primary, marginTop: 8, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 },
  mealItem: { fontSize: 12, color: C.textSub, lineHeight: 18 },
  mealCost: { fontSize: 11, color: C.textDim, marginTop: 6 },
  mealValidation: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: C.border, marginTop: 4 },
  mealValidationTitle: { fontSize: 14, fontWeight: '700', color: C.text, textAlign: 'center' },
  mealValidationBtns: { flexDirection: 'row', gap: 10 },
  mealBtnDone: { flex: 1, backgroundColor: '#052010', borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: C.green },
  mealBtnDoneText: { fontSize: 14, fontWeight: '800', color: C.green },
  mealBtnSkipped: { flex: 1, backgroundColor: '#1a0505', borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#ef4444' },
  mealBtnSkippedText: { fontSize: 14, fontWeight: '800', color: '#ef4444' },
  mealStatusBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 14, marginTop: 4 },
  mealStatusDone: { backgroundColor: '#052010', borderWidth: 1, borderColor: C.green },
  mealStatusSkipped: { backgroundColor: '#1a0505', borderWidth: 1, borderColor: '#ef4444' },
  mealStatusIcon: { fontSize: 18 },
  mealStatusText: { flex: 1, fontSize: 13, fontWeight: '700', color: C.text },
});
