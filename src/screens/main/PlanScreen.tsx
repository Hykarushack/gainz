import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useStore } from '../../store';
import { C } from '../../constants/theme';

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MUSCLE_COLORS: Record<string, string> = {
  'Pectoraux': '#ef4444', 'Dos': '#3b82f6', 'Épaules': '#8b5cf6',
  'Biceps': '#f59e0b', 'Triceps': '#f97316', 'Jambes': '#22c55e',
  'Abdominaux': '#06b6d4', 'Trapèzes': '#ec4899', 'Fessiers': '#10b981',
};
const muscleColor = (m: string) => {
  const key = Object.keys(MUSCLE_COLORS).find((k) => m.toLowerCase().includes(k.toLowerCase()));
  return key ? MUSCLE_COLORS[key] : C.primary;
};

export default function PlanScreen() {
  const trainingPlan = useStore((s) => s.trainingPlan);
  const nutritionPlan = useStore((s) => s.nutritionPlan);
  const profile = useStore((s) => s.profile);
  const completedSessionDates = useStore((s) => s.completedSessionDates);

  const [tab, setTab] = useState<'training' | 'nutrition'>('training');
  const [nutriWeek, setNutriWeek] = useState(0); // index 0-3

  if (!trainingPlan || !nutritionPlan) return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>📋</Text>
        <Text style={styles.emptyTitle}>Aucun programme</Text>
        <Text style={styles.emptySub}>Génère ton programme depuis l'accueil.</Text>
      </View>
    </SafeAreaView>
  );

  const week = trainingPlan.weeks[0]; // une semaine type répétée
  const todayDow = (new Date().getDay() + 6) % 7;

  // Semaine nutrition active
  const activeNutriWeek = nutritionPlan.weeks?.[nutriWeek] ?? nutritionPlan.weeklyMeals;
  const weekTotalCals = activeNutriWeek.reduce((sum, day) =>
    sum + day.meals.reduce((s, m) => s + m.calories, 0), 0);
  const weekAvgCals = Math.round(weekTotalCals / 7);
  const weekTotalProt = activeNutriWeek.reduce((sum, day) =>
    sum + day.meals.reduce((s, m) => s + m.protein, 0), 0);
  const weekAvgProt = Math.round(weekTotalProt / 7);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={[styles.tab, tab === 'training' && styles.tabActive]} onPress={() => setTab('training')}>
          <Text style={[styles.tabText, tab === 'training' && styles.tabTextActive]}>Entraînement</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'nutrition' && styles.tabActive]} onPress={() => setTab('nutrition')}>
          <Text style={[styles.tabText, tab === 'nutrition' && styles.tabTextActive]}>Nutrition</Text>
        </TouchableOpacity>
      </View>

      {tab === 'training' && (
        <>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {week.days.map((day, i) => {
              const isToday = day.dayOfWeek === todayDow;
              const today = new Date().toISOString().slice(0, 10);
              const isDone = completedSessionDates.includes(today) && isToday;

              return (
                <View key={i} style={[styles.dayCard, isToday && styles.dayCardToday]}>
                  <View style={styles.dayHeader}>
                    <View style={styles.dayLabelWrap}>
                      <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{DAYS[day.dayOfWeek]}</Text>
                      {isToday && <View style={styles.todayBadge}><Text style={styles.todayBadgeText}>Aujourd'hui</Text></View>}
                    </View>
                    {isDone && <Text style={styles.doneMark}>✓</Text>}
                  </View>

                  {day.workout ? (
                    <View style={styles.workoutContent}>
                      <Text style={styles.workoutName}>{day.workout.name}</Text>
                      <Text style={styles.workoutMeta}>{day.workout.exercises.length} exercices · ~{day.workout.durationMinutes} min</Text>
                      <View style={styles.exList}>
                        {day.workout.exercises.map((ex, j) => (
                          <View key={j} style={styles.exRow}>
                            <View style={[styles.exDot, { backgroundColor: muscleColor(ex.muscleGroup) }]} />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.exName}>{ex.name}</Text>
                              <Text style={styles.exMeta}>{ex.sets}×{ex.reps} · {ex.restSeconds}s repos</Text>
                            </View>
                            <Text style={[styles.exMuscle, { color: muscleColor(ex.muscleGroup) }]}>{ex.muscleGroup}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <View style={styles.restRow}>
                      <Text style={styles.restEmoji}>🛌</Text>
                      <Text style={styles.restText}>Repos</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </>
      )}

      {tab === 'nutrition' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Sélecteur semaine nutrition */}
          {nutritionPlan.weeks && nutritionPlan.weeks.length > 1 && (
            <View style={styles.nutriWeekNav}>
              <TouchableOpacity
                style={[styles.nutriWeekBtn, nutriWeek === 0 && styles.nutriWeekBtnDisabled]}
                onPress={() => setNutriWeek((w) => Math.max(0, w - 1))}
                disabled={nutriWeek === 0}
              >
                <Text style={styles.nutriWeekBtnText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.nutriWeekLabel}>Semaine {nutriWeek + 1} / {nutritionPlan.weeks.length}</Text>
              <TouchableOpacity
                style={[styles.nutriWeekBtn, nutriWeek === nutritionPlan.weeks.length - 1 && styles.nutriWeekBtnDisabled]}
                onPress={() => setNutriWeek((w) => Math.min((nutritionPlan.weeks?.length ?? 1) - 1, w + 1))}
                disabled={nutriWeek === (nutritionPlan.weeks?.length ?? 1) - 1}
              >
                <Text style={styles.nutriWeekBtnText}>›</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Résumé hebdo */}
          <View style={styles.nutriSummary}>
            <View style={styles.nutriSummaryItem}>
              <Text style={styles.nutriSummaryValue}>{weekAvgCals}</Text>
              <Text style={styles.nutriSummaryLabel}>kcal/jour</Text>
            </View>
            <View style={styles.nutriDivider} />
            <View style={styles.nutriSummaryItem}>
              <Text style={[styles.nutriSummaryValue, { color: C.green }]}>{weekAvgProt}g</Text>
              <Text style={styles.nutriSummaryLabel}>protéines/jour</Text>
            </View>
            <View style={styles.nutriDivider} />
            <View style={styles.nutriSummaryItem}>
              <Text style={[styles.nutriSummaryValue, { color: C.yellow }]}>{profile?.monthlyFoodBudget ?? '?'}€</Text>
              <Text style={styles.nutriSummaryLabel}>budget/mois</Text>
            </View>
          </View>

          {activeNutriWeek.map((day, i) => {
            const dayTotalCals = day.meals.reduce((s, m) => s + m.calories, 0);
            const dayTotalProt = day.meals.reduce((s, m) => s + m.protein, 0);
            const isToday = day.dayOfWeek === todayDow;

            return (
              <View key={i} style={[styles.dayCard, isToday && styles.dayCardToday]}>
                <View style={styles.dayHeader}>
                  <View style={styles.dayLabelWrap}>
                    <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{DAYS[day.dayOfWeek]}</Text>
                    {isToday && <View style={styles.todayBadge}><Text style={styles.todayBadgeText}>Aujourd'hui</Text></View>}
                  </View>
                  <Text style={styles.dayCalories}>{dayTotalCals} kcal · {dayTotalProt}g prot</Text>
                </View>

                <View style={styles.mealList}>
                  {day.meals.map((meal, j) => (
                    <View key={j} style={styles.mealRow}>
                      <View style={[styles.mealDot, { backgroundColor: meal.isCheatMeal ? C.yellow : C.green }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.mealName}>{meal.name}</Text>
                        <Text style={styles.mealMeta}>{meal.calories} kcal · {meal.protein}g prot</Text>
                      </View>
                      {meal.estimatedCost ? <Text style={styles.mealCost}>{meal.estimatedCost.toFixed(2)}€</Text> : null}
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: C.white },
  emptySub: { fontSize: 14, color: C.textSub },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: C.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: C.textDim },
  tabTextActive: { color: C.primary, fontWeight: '800' },
  weekStrip: { maxHeight: 52, borderBottomWidth: 1, borderBottomColor: C.border },
  weekStripContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  weekBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: C.bgCard, borderWidth: 1, borderColor: C.border },
  weekBtnActive: { backgroundColor: C.primary, borderColor: C.primary },
  weekBtnText: { fontSize: 13, fontWeight: '700', color: C.textDim },
  weekBtnTextActive: { color: C.white },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },

  // Day card
  dayCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.border, gap: 12 },
  dayCardToday: { borderColor: C.primary, borderWidth: 1.5 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayLabel: { fontSize: 14, fontWeight: '800', color: C.textSub, textTransform: 'uppercase', letterSpacing: 1 },
  dayLabelToday: { color: C.primary },
  todayBadge: { backgroundColor: '#1a0800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  todayBadgeText: { fontSize: 11, color: C.primary, fontWeight: '700' },
  doneMark: { fontSize: 18, color: C.green },
  dayCalories: { fontSize: 12, color: C.textSub },

  // Training
  workoutContent: { gap: 8 },
  workoutName: { fontSize: 16, fontWeight: '800', color: C.white },
  workoutMeta: { fontSize: 12, color: C.textSub },
  exList: { gap: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  exName: { fontSize: 13, fontWeight: '700', color: C.text },
  exMeta: { fontSize: 11, color: C.textSub },
  exMuscle: { fontSize: 10, fontWeight: '700' },
  restRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  restEmoji: { fontSize: 18 },
  restText: { fontSize: 14, color: C.textDim },

  // Nutrition
  nutriWeekNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.bgCard, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: C.border, marginBottom: 4 },
  nutriWeekBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  nutriWeekBtnDisabled: { opacity: 0.3 },
  nutriWeekBtnText: { fontSize: 22, color: C.primary, fontWeight: '900' },
  nutriWeekLabel: { fontSize: 15, fontWeight: '800', color: C.white },
  nutriSummary: { flexDirection: 'row', backgroundColor: C.bgCard, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.border, marginBottom: 4 },
  nutriSummaryItem: { flex: 1, alignItems: 'center', gap: 4 },
  nutriSummaryValue: { fontSize: 20, fontWeight: '900', color: C.primary },
  nutriSummaryLabel: { fontSize: 11, color: C.textSub },
  nutriDivider: { width: 1, backgroundColor: C.border, marginVertical: 4 },
  mealList: { gap: 8 },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  mealName: { fontSize: 13, fontWeight: '700', color: C.text },
  mealMeta: { fontSize: 11, color: C.textSub },
  mealCost: { fontSize: 11, color: C.textDim },
});
