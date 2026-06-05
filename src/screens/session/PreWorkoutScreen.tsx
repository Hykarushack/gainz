import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { TIBO_MESSAGES_WARMUP } from '../../constants/tibo';
import { WorkoutSession } from '../../types';
import { C } from '../../constants/theme';
import { useStore } from '../../store';
import TiboMessage from '../../components/TiboMessage';

interface Props {
  workout: WorkoutSession;
  onReady: () => void;
}

function getSecondsUntil(hour: number, minute: number): number {
  const now = new Date();
  const target = new Date();
  target.setHours(hour, minute, 0, 0);
  return Math.floor((target.getTime() - now.getTime()) / 1000);
}

export default function PreWorkoutScreen({ workout, onReady }: Props) {
  const profile = useStore((s) => s.profile);
  const [msg] = useState(TIBO_MESSAGES_WARMUP[Math.floor(Math.random() * TIBO_MESSAGES_WARMUP.length)]);

  // Calcul du temps restant en temps réel (mis à jour toutes les secondes)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const trainingHour = profile?.trainingHour ?? 8;
  const trainingMinute = profile?.trainingMinute ?? 0;

  useEffect(() => {
    // Initialiser dès que le profil est dispo
    const s = getSecondsUntil(trainingHour, trainingMinute);
    setSecondsLeft(s);

    const interval = setInterval(() => {
      const remaining = getSecondsUntil(trainingHour, trainingMinute);
      setSecondsLeft(remaining);
      // Quand le temps est écoulé, passer à la séance
      if (remaining <= 0 && remaining > -10) {
        clearInterval(interval);
        onReady();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [trainingHour, trainingMinute]);

  if (secondsLeft === null) return null; // chargement

  const isLate = secondsLeft < 0;
  // Pour l'affichage du countdown, on cap à 30min max (si l'écran s'ouvre en avance)
  const displaySeconds = isLate ? 0 : Math.min(secondsLeft, 30 * 60);
  const minutes = Math.floor(displaySeconds / 60);
  const seconds = displaySeconds % 60;

  const sessionTime = `${String(trainingHour).padStart(2, '0')}:${String(trainingMinute).padStart(2, '0')}`;
  // Progression de la barre : de 0% (30min avant) à 100% (heure de séance)
  const progressPct = isLate ? 1 : Math.max(0, 1 - secondsLeft / (30 * 60));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.tiboSection}>
          <TiboMessage
            message={isLate
              ? "Allez, lance-toi maintenant. T'as déjà perdu assez de temps frère !"
              : msg}
            size="lg"
          />
        </View>

        {isLate ? (
          <View style={styles.lateCard}>
            <Text style={styles.lateEmoji}>⚠️</Text>
            <Text style={styles.lateTitle}>T'es en retard !</Text>
            <Text style={styles.lateSub}>La séance était prévue à {sessionTime}</Text>
          </View>
        ) : (
          <View style={styles.countdownCard}>
            <Text style={styles.countdownLabel}>Séance dans</Text>
            <Text style={styles.countdown}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.round(progressPct * 100)}%` as any }]} />
            </View>
            <Text style={styles.sessionTime}>Heure prévue : {sessionTime}</Text>
          </View>
        )}

        <View style={styles.workoutCard}>
          <Text style={styles.workoutLabel}>Au programme</Text>
          <Text style={styles.workoutName}>{workout.name}</Text>
          <Text style={styles.workoutMeta}>{workout.exercises.length} exercices · ~{workout.durationMinutes} min</Text>
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={onReady} activeOpacity={0.85}>
          <Text style={styles.startBtnText}>
            {isLate ? 'Lancer la séance →' : 'Je suis prêt, on y va'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, padding: 20, gap: 20, justifyContent: 'space-between' },
  tiboSection: { paddingTop: 12 },
  countdownCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 24, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.border },
  countdownLabel: { fontSize: 13, color: C.textSub, fontWeight: '600' },
  countdown: { fontSize: 64, fontWeight: '900', color: C.white, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  progressTrack: { width: '100%', height: 6, backgroundColor: C.bg, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: C.primary, borderRadius: 3 },
  sessionTime: { fontSize: 12, color: C.textDim },
  lateCard: { backgroundColor: '#1a0800', borderRadius: 20, padding: 24, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.primary },
  lateEmoji: { fontSize: 36 },
  lateTitle: { fontSize: 20, fontWeight: '900', color: C.primary },
  lateSub: { fontSize: 13, color: C.textSub },
  workoutCard: { backgroundColor: C.bgCard, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.border, borderLeftWidth: 4, borderLeftColor: C.primary, gap: 4 },
  workoutLabel: { fontSize: 11, color: C.primary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  workoutName: { fontSize: 18, fontWeight: '800', color: C.white },
  workoutMeta: { fontSize: 12, color: C.textSub },
  startBtn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  startBtnText: { fontSize: 16, fontWeight: '800', color: C.white },
});
