import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Metabolism, Goal } from '../../types';
import { C } from '../../constants/theme';

interface Props {
  onNext: (data: { weight: number; height: number; age: number; metabolism: Metabolism; goal: Goal }) => void;
}

const GOALS: { value: Goal; emoji: string; label: string; desc: string }[] = [
  { value: 'bulk',     emoji: '💪', label: 'Prise de masse',  desc: 'Surplus calorique, volume élevé' },
  { value: 'cut',      emoji: '🔥', label: 'Sèche',           desc: 'Déficit cal, cardio, repos courts' },
  { value: 'strength', emoji: '🏋️', label: 'Force',           desc: 'Charges max, 5×5, repos longs' },
  { value: 'maintain', emoji: '⚖️', label: 'Maintien',        desc: 'Équilibre force et volume' },
];

const METABOLISMS: { value: Metabolism; emoji: string; label: string; desc: string }[] = [
  { value: 'slow',   emoji: '🐢', label: 'Lent',   desc: 'Stocke facilement' },
  { value: 'normal', emoji: '⚡', label: 'Normal', desc: 'Équilibré' },
  { value: 'fast',   emoji: '🚀', label: 'Rapide', desc: 'Brûle vite' },
];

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
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.border },
  dotActive: { backgroundColor: C.primary },
});

export default function Step1Profile({ onNext }: Props) {
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [age, setAge] = useState('');
  const [metabolism, setMetabolism] = useState<Metabolism>('normal');
  const [goal, setGoal] = useState<Goal>('bulk');
  const canContinue = weight && height && age && Number(weight) > 0 && Number(height) > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProgressBar step={1} total={3} />
        <Text style={styles.title}>Ton profil</Text>
        <Text style={styles.sub}>On adapte ton programme à toi, pas à quelqu'un d'autre.</Text>

        {/* Métriques */}
        <View style={styles.metricsRow}>
          {[
            { label: 'Poids', unit: 'kg', value: weight, setter: setWeight, placeholder: '75' },
            { label: 'Taille', unit: 'cm', value: height, setter: setHeight, placeholder: '178' },
            { label: 'Âge', unit: 'ans', value: age, setter: setAge, placeholder: '22' },
          ].map((field) => (
            <View key={field.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{field.label}</Text>
              <TextInput
                style={styles.metricInput}
                keyboardType="numeric"
                value={field.value}
                onChangeText={field.setter}
                placeholder={field.placeholder}
                placeholderTextColor={C.textDim}
              />
              <Text style={styles.metricUnit}>{field.unit}</Text>
            </View>
          ))}
        </View>

        {/* Métabolisme */}
        <Text style={styles.sectionLabel}>Métabolisme</Text>
        <View style={styles.metaRow}>
          {METABOLISMS.map((m) => (
            <TouchableOpacity
              key={m.value}
              style={[styles.metaBtn, metabolism === m.value && styles.metaBtnActive]}
              onPress={() => setMetabolism(m.value)}
              activeOpacity={0.8}
            >
              <Text style={styles.metaBtnEmoji}>{m.emoji}</Text>
              <Text style={[styles.metaBtnLabel, metabolism === m.value && styles.metaBtnLabelActive]}>{m.label}</Text>
              <Text style={styles.metaBtnDesc}>{m.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Objectif */}
        <Text style={styles.sectionLabel}>Objectif</Text>
        <View style={styles.goalList}>
          {GOALS.map((g) => (
            <TouchableOpacity
              key={g.value}
              style={[styles.goalBtn, goal === g.value && styles.goalBtnActive]}
              onPress={() => setGoal(g.value)}
              activeOpacity={0.8}
            >
              <Text style={styles.goalEmoji}>{g.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.goalLabel, goal === g.value && styles.goalLabelActive]}>{g.label}</Text>
                <Text style={styles.goalDesc}>{g.desc}</Text>
              </View>
              {goal === g.value && <Text style={styles.goalCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.btn, !canContinue && styles.btnDisabled]}
          disabled={!canContinue}
          onPress={() => onNext({ weight: +weight, height: +height, age: +age, metabolism, goal })}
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
  metricsRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  metricCard: { flex: 1, backgroundColor: C.bgCard, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: C.border },
  metricLabel: { fontSize: 11, color: C.textSub, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  metricInput: { fontSize: 24, fontWeight: '900', color: C.white, textAlign: 'center', width: '100%' },
  metricUnit: { fontSize: 12, color: C.textDim },
  sectionLabel: { fontSize: 15, fontWeight: '800', color: C.white, marginBottom: 12 },
  metaRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  metaBtn: { flex: 1, backgroundColor: C.bgCard, borderRadius: 16, padding: 14, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.border },
  metaBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  metaBtnEmoji: { fontSize: 24 },
  metaBtnLabel: { fontSize: 13, fontWeight: '800', color: C.textSub },
  metaBtnLabelActive: { color: C.primary },
  metaBtnDesc: { fontSize: 10, color: C.textDim, textAlign: 'center' },
  goalList: { gap: 10, marginBottom: 28 },
  goalBtn: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.bgCard, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border },
  goalBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  goalEmoji: { fontSize: 28 },
  goalLabel: { fontSize: 15, fontWeight: '800', color: C.textSub },
  goalLabelActive: { color: C.primary },
  goalDesc: { fontSize: 12, color: C.textDim, marginTop: 2 },
  goalCheck: { fontSize: 18, color: C.primary, fontWeight: '900' },
  btn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 16, fontWeight: '900', color: C.white },
});
