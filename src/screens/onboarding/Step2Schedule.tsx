import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { C } from '../../constants/theme';

const DAYS = [
  { short: 'L', full: 'Lundi' },
  { short: 'M', full: 'Mardi' },
  { short: 'M', full: 'Mercredi' },
  { short: 'J', full: 'Jeudi' },
  { short: 'V', full: 'Vendredi' },
  { short: 'S', full: 'Samedi' },
  { short: 'D', full: 'Dimanche' },
];

interface Props {
  onNext: (data: { trainingDays: number[]; trainingHour: number; trainingMinute: number; cheatMealsPerWeek: number }) => void;
}

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={pb.wrap}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[pb.dot, i < step && pb.dotActive]} />
      ))}
    </View>
  );
}
const pb = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: 6, marginBottom: 24 },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#1a1a1a' },
  dotActive: { backgroundColor: C.primary },
});

export default function Step2Schedule({ onNext }: Props) {
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [hour, setHour] = useState(18);
  const [minute, setMinute] = useState(0);
  const [cheat, setCheat] = useState(1);

  const toggleDay = (d: number) =>
    setSelectedDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort());

  const canContinue = selectedDays.length > 0;

  const adjustHour = (delta: number) => setHour((h) => (h + delta + 24) % 24);
  const adjustMinute = (delta: number) => setMinute((m) => (m + delta + 60) % 60);

  const preHour = minute < 30 ? (hour === 0 ? 23 : hour - 1) : hour;
  const preMin = minute < 30 ? minute + 30 : minute - 30;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProgressBar step={2} total={3} />
        <Text style={styles.title}>Planning</Text>
        <Text style={styles.sub}>Quand et combien de fois tu t'entraînes par semaine ?</Text>

        {/* Jours */}
        <Text style={styles.sectionLabel}>Jours d'entraînement</Text>
        <View style={styles.daysGrid}>
          {DAYS.map((d, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.dayBtn, selectedDays.includes(i) && styles.dayBtnActive]}
              onPress={() => toggleDay(i)}
              activeOpacity={0.8}
            >
              <Text style={[styles.dayShort, selectedDays.includes(i) && styles.dayShortActive]}>{d.short}</Text>
              <Text style={[styles.dayFull, selectedDays.includes(i) && styles.dayFullActive]}>{d.full}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.dayCount}>{selectedDays.length} jour{selectedDays.length > 1 ? 's' : ''} sélectionné{selectedDays.length > 1 ? 's' : ''}</Text>

        {/* Heure */}
        <Text style={styles.sectionLabel}>Heure de séance</Text>
        <View style={styles.timeCard}>
          <View style={styles.timePicker}>
            <View style={styles.timeUnit}>
              <TouchableOpacity style={styles.timeArrow} onPress={() => adjustHour(1)}>
                <Text style={styles.timeArrowText}>▲</Text>
              </TouchableOpacity>
              <Text style={styles.timeValue}>{String(hour).padStart(2, '0')}</Text>
              <TouchableOpacity style={styles.timeArrow} onPress={() => adjustHour(-1)}>
                <Text style={styles.timeArrowText}>▼</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.timeSep}>:</Text>
            <View style={styles.timeUnit}>
              <TouchableOpacity style={styles.timeArrow} onPress={() => adjustMinute(15)}>
                <Text style={styles.timeArrowText}>▲</Text>
              </TouchableOpacity>
              <Text style={styles.timeValue}>{String(minute).padStart(2, '0')}</Text>
              <TouchableOpacity style={styles.timeArrow} onPress={() => adjustMinute(-15)}>
                <Text style={styles.timeArrowText}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.timeHint}>
            🔔 Rappel à {String(preHour).padStart(2, '0')}:{String(preMin).padStart(2, '0')} (30 min avant)
          </Text>
        </View>

        {/* Cheat meals */}
        <Text style={styles.sectionLabel}>Cheat meals par semaine</Text>
        <View style={styles.cheatRow}>
          {[0, 1, 2, 3].map((n) => (
            <TouchableOpacity
              key={n}
              style={[styles.cheatBtn, cheat === n && styles.cheatBtnActive]}
              onPress={() => setCheat(n)}
              activeOpacity={0.8}
            >
              <Text style={styles.cheatEmoji}>{n === 0 ? '🥗' : n === 1 ? '🍕' : n === 2 ? '🍔' : '🎉'}</Text>
              <Text style={[styles.cheatLabel, cheat === n && styles.cheatLabelActive]}>
                {n === 0 ? 'Aucun' : `${n} fois`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.btn, !canContinue && styles.btnDisabled]}
          disabled={!canContinue}
          onPress={() => onNext({ trainingDays: selectedDays, trainingHour: hour, trainingMinute: minute, cheatMealsPerWeek: cheat })}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>Continuer →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { padding: 24, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '900', color: C.white, marginBottom: 6 },
  sub: { fontSize: 14, color: C.textSub, marginBottom: 28, lineHeight: 20 },
  sectionLabel: { fontSize: 15, fontWeight: '800', color: C.white, marginBottom: 12 },
  daysGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  dayBtn: { flex: 1, backgroundColor: C.bgCard, borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: C.border },
  dayBtnActive: { backgroundColor: '#1a0800', borderColor: C.primary },
  dayShort: { fontSize: 14, fontWeight: '900', color: C.textDim },
  dayShortActive: { color: C.primary },
  dayFull: { fontSize: 8, color: C.textDim },
  dayFullActive: { color: C.primary },
  dayCount: { fontSize: 13, color: C.textSub, marginBottom: 28, textAlign: 'center' },
  timeCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.border, alignItems: 'center', gap: 16, marginBottom: 28 },
  timePicker: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeUnit: { alignItems: 'center', gap: 8 },
  timeArrow: { padding: 8 },
  timeArrowText: { fontSize: 18, color: C.primary, fontWeight: '900' },
  timeValue: { fontSize: 44, fontWeight: '900', color: C.white, width: 70, textAlign: 'center' },
  timeSep: { fontSize: 36, fontWeight: '900', color: C.textSub, paddingBottom: 8 },
  timeHint: { fontSize: 13, color: C.textSub },
  cheatRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  cheatBtn: { flex: 1, backgroundColor: C.bgCard, borderRadius: 16, padding: 14, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.border },
  cheatBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  cheatEmoji: { fontSize: 24 },
  cheatLabel: { fontSize: 12, fontWeight: '700', color: C.textSub },
  cheatLabelActive: { color: C.primary },
  btn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 16, fontWeight: '900', color: C.white },
});
