import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Vibration, SafeAreaView, ScrollView } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useStore } from '../../store';
import { TIBO_MESSAGES_SET_DONE, TIBO_MESSAGES_LAST_SET, TIBO_MESSAGES_SESSION_DONE, TIBO_MESSAGES_START } from '../../constants/tibo';
import { SESSION_POINTS } from '../../constants/grades';
import { C } from '../../constants/theme';
import { WorkoutSession } from '../../types';
import TiboMessage from '../../components/TiboMessage';

const SHAKE_THRESHOLD = 2.0;
const randomFrom = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

interface Props {
  workout: WorkoutSession;
  onSessionDone: (pts: number) => void;
}

export default function SessionScreen({ workout, onSessionDone }: Props) {
  const sessionState = useStore((s) => s.sessionState);
  const updateSessionState = useStore((s) => s.updateSessionState);
  const addPoints = useStore((s) => s.addPoints);

  const [msg, setMsg] = useState(randomFrom(TIBO_MESSAGES_START));

  // Garde l'écran allumé pendant toute la séance
  useEffect(() => {
    activateKeepAwakeAsync();
    return () => { deactivateKeepAwake(); };
  }, []);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastShakeRef = useRef(0);

  // Refs pour éviter stale closure
  const sessionStateRef = useRef(sessionState);
  const currentExerciseRef = useRef(workout.exercises[sessionState.currentExerciseIndex]);
  const isLastSetRef = useRef(false);
  const isLastExerciseRef = useRef(false);

  useEffect(() => {
    const ex = workout.exercises[sessionState.currentExerciseIndex];
    sessionStateRef.current = sessionState;
    currentExerciseRef.current = ex;
    isLastSetRef.current = ex ? sessionState.currentSetIndex >= ex.sets - 1 : false;
    isLastExerciseRef.current = sessionState.currentExerciseIndex >= workout.exercises.length - 1;
  });

  useEffect(() => {
    if (sessionState.phase !== 'active') return;
    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const total = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (total > SHAKE_THRESHOLD && now - lastShakeRef.current > 1500) {
        lastShakeRef.current = now;
        handleSetDone();
      }
    });
    return () => sub.remove();
  }, [sessionState.phase]);

  const startRestTimer = (seconds: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRestTimer(seconds);
    updateSessionState({ phase: 'rest' });
    timerRef.current = setInterval(() => {
      setRestTimer((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timerRef.current!);
          updateSessionState({ phase: 'active' });
          Vibration.vibrate([0, 300, 100, 300, 100, 300]);
          return null;
        }
        if (prev <= 6 && prev > 1) Vibration.vibrate(80);
        return prev - 1;
      });
    }, 1000);
  };

  const handleSetDone = () => {
    const ss = sessionStateRef.current;
    const ex = currentExerciseRef.current;
    if (ss.phase !== 'active' || !ex) return;

    const completedSets = [...ss.completedSets, {
      exerciseIndex: ss.currentExerciseIndex,
      setIndex: ss.currentSetIndex,
      completedAt: new Date().toISOString(),
    }];
    Vibration.vibrate(300);

    if (isLastSetRef.current && isLastExerciseRef.current) {
      setMsg(randomFrom(TIBO_MESSAGES_SESSION_DONE));
      updateSessionState({ phase: 'completed', completedSets });
      const pts = SESSION_POINTS.completed + SESSION_POINTS.allSetsBonus;
      addPoints(pts);
      setTimeout(() => onSessionDone(pts), 2500);
      return;
    }
    if (isLastSetRef.current) {
      setMsg(randomFrom(TIBO_MESSAGES_SET_DONE));
      updateSessionState({ completedSets, currentExerciseIndex: ss.currentExerciseIndex + 1, currentSetIndex: 0 });
    } else {
      setMsg(randomFrom(ss.currentSetIndex === ex.sets - 2 ? TIBO_MESSAGES_LAST_SET : TIBO_MESSAGES_SET_DONE));
      updateSessionState({ completedSets, currentSetIndex: ss.currentSetIndex + 1 });
    }
    startRestTimer(ex.restSeconds);
  };

  const totalSets = workout.exercises.reduce((acc, ex) => acc + ex.sets, 0);
  const doneSets = sessionState.completedSets.length;

  // Écran de départ
  if (sessionState.phase === 'idle') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.idleContainer}>
          <TiboMessage message={msg} size="lg" />
          <View style={styles.sessionInfoCard}>
            <Text style={styles.sessionInfoLabel}>Séance d'aujourd'hui</Text>
            <Text style={styles.sessionInfoName}>{workout.name}</Text>
            <Text style={styles.sessionInfoMeta}>{workout.exercises.length} exercices · {totalSets} séries · ~{workout.durationMinutes} min</Text>
          </View>
          <View style={styles.exPreviewList}>
            {workout.exercises.map((ex, i) => (
              <View key={i} style={styles.exPreviewRow}>
                <View style={styles.exPreviewNum}><Text style={styles.exPreviewNumText}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exPreviewName}>{ex.name}</Text>
                  <Text style={styles.exPreviewMeta}>{ex.sets}×{ex.reps} · {ex.restSeconds}s repos</Text>
                </View>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.mainBtn} onPress={() => updateSessionState({ phase: 'active', startedAt: new Date().toISOString() })} activeOpacity={0.85}>
            <Text style={styles.mainBtnText}>Je commence 💪</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Séance terminée
  if (sessionState.phase === 'completed') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.completedContainer}>
          <TiboMessage message={msg} size="lg" />
          <View style={styles.completedBadge}>
            <Text style={styles.completedEmoji}>🏆</Text>
            <Text style={styles.completedTitle}>Séance terminée !</Text>
            <Text style={styles.completedSub}>{doneSets}/{totalSets} séries complétées</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const currentExercise = workout.exercises[sessionState.currentExerciseIndex];
  if (!currentExercise) return null;

  const barFilled = Math.min(20, Math.max(0, Math.round((doneSets / totalSets) * 20)));
  const restPct = (restTimer !== null && currentExercise.restSeconds)
    ? (currentExercise.restSeconds - restTimer) / currentExercise.restSeconds : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.activeContainer}>

        {/* Tibo + message */}
        <View style={styles.tiboSection}>
          <TiboMessage message={msg} size="sm" />
        </View>

        {/* Exercice courant */}
        <View style={styles.exerciseCard}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseMuscle}>{currentExercise.muscleGroup}</Text>
            <Text style={styles.exerciseCounter}>{sessionState.currentExerciseIndex + 1}/{workout.exercises.length}</Text>
          </View>
          <Text style={styles.exerciseName}>{currentExercise.name}</Text>
          <View style={styles.seriesBadge}>
            <Text style={styles.seriesBadgeText}>
              Série {sessionState.currentSetIndex + 1} / {currentExercise.sets}
            </Text>
            <Text style={styles.seriesReps}>{currentExercise.reps} reps</Text>
          </View>
          {currentExercise.notes ? <Text style={styles.exerciseNotes}>{currentExercise.notes}</Text> : null}
        </View>

        {/* Repos ou shake */}
        {sessionState.phase === 'rest' && restTimer !== null ? (
          <View style={styles.restCard}>
            <Text style={styles.restLabel}>Récupération</Text>
            <Text style={styles.restTime}>{restTimer}s</Text>
            <View style={styles.restTrack}>
              <View style={[styles.restFill, { width: `${Math.round(restPct * 100)}%` as any }]} />
            </View>
            <Text style={styles.restNext}>
              Prochain : {isLastSetRef.current
                ? workout.exercises[sessionState.currentExerciseIndex + 1]?.name ?? 'Fin'
                : `Série ${sessionState.currentSetIndex + 2}/${currentExercise.sets}`}
            </Text>
          </View>
        ) : (
          <View style={styles.shakeCard}>
            <Text style={styles.shakeEmoji}>📳</Text>
            <Text style={styles.shakeTitle}>Secoue le téléphone quand t'as fini</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={handleSetDone} activeOpacity={0.85}>
              <Text style={styles.doneBtnText}>Fini ! ✓</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Progression */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Progression</Text>
            <Text style={styles.progressCount}>{doneSets}/{totalSets} séries</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round((doneSets / totalSets) * 100)}%` as any }]} />
          </View>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },

  // Idle
  idleContainer: { padding: 20, gap: 20, paddingBottom: 40 },
  sessionInfoCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.border, borderLeftWidth: 4, borderLeftColor: C.primary, gap: 6 },
  sessionInfoLabel: { fontSize: 11, color: C.primary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  sessionInfoName: { fontSize: 20, fontWeight: '800', color: C.white },
  sessionInfoMeta: { fontSize: 12, color: C.textSub },
  exPreviewList: { gap: 10 },
  exPreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  exPreviewNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  exPreviewNumText: { fontSize: 12, fontWeight: '700', color: C.textSub },
  exPreviewName: { fontSize: 14, fontWeight: '700', color: C.text },
  exPreviewMeta: { fontSize: 11, color: C.textSub },
  mainBtn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  mainBtnText: { fontSize: 16, fontWeight: '800', color: C.white },

  // Completed
  completedContainer: { flex: 1, padding: 24, gap: 32, justifyContent: 'center' },
  completedBadge: { backgroundColor: C.bgCard, borderRadius: 24, padding: 32, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.border },
  completedEmoji: { fontSize: 56 },
  completedTitle: { fontSize: 24, fontWeight: '900', color: C.white },
  completedSub: { fontSize: 14, color: C.textSub },

  // Active
  activeContainer: { flex: 1, padding: 20, gap: 16, justifyContent: 'space-between' },
  tiboSection: {},
  exerciseCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.border, borderLeftWidth: 4, borderLeftColor: C.primary, gap: 12 },
  exerciseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exerciseMuscle: { fontSize: 11, color: C.primary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  exerciseCounter: { fontSize: 12, color: C.textDim, backgroundColor: C.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  exerciseName: { fontSize: 22, fontWeight: '900', color: C.white },
  seriesBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seriesBadgeText: { fontSize: 15, fontWeight: '700', color: C.text },
  seriesReps: { fontSize: 20, fontWeight: '900', color: C.primary },
  exerciseNotes: { fontSize: 12, color: C.textSub, fontStyle: 'italic' },
  restCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.border },
  restLabel: { fontSize: 12, color: C.textSub, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  restTime: { fontSize: 60, fontWeight: '900', color: C.green },
  restTrack: { width: '100%', height: 8, backgroundColor: C.bg, borderRadius: 4, overflow: 'hidden' },
  restFill: { height: '100%', backgroundColor: C.green, borderRadius: 4 },
  restNext: { fontSize: 12, color: C.textSub },
  shakeCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 28, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.border },
  shakeEmoji: { fontSize: 36 },
  shakeTitle: { fontSize: 14, color: C.textSub },
  doneBtn: { marginTop: 8, backgroundColor: C.primary, borderRadius: 14, paddingHorizontal: 32, paddingVertical: 14 },
  doneBtnText: { fontSize: 17, fontWeight: '900', color: C.white },
  progressSection: { gap: 8 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 13, fontWeight: '600', color: C.textSub },
  progressCount: { fontSize: 13, fontWeight: '700', color: C.text },
  progressTrack: { height: 8, backgroundColor: C.bgCard, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: C.primary, borderRadius: 4 },
});
