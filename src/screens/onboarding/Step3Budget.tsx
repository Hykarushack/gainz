import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { C } from '../../constants/theme';

interface Props {
  onNext: (data: { monthlyFoodBudget: number }) => void;
}

const PRESETS = [
  { value: 150, label: '150€', desc: 'Petit budget' },
  { value: 200, label: '200€', desc: 'Correct' },
  { value: 300, label: '300€', desc: 'Confortable' },
  { value: 400, label: '400€', desc: 'Premium' },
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
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#1a1a1a' },
  dotActive: { backgroundColor: C.primary },
});

export default function Step3Budget({ onNext }: Props) {
  const [budget, setBudget] = useState('');

  const daily = budget ? (parseFloat(budget) / 30).toFixed(2) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProgressBar step={3} total={3} />
        <Text style={styles.title}>Budget nutrition</Text>
        <Text style={styles.sub}>Combien tu mets dans ta bouffe par mois ? On optimise ton plan en fonction.</Text>

        {/* Presets */}
        <View style={styles.presetsGrid}>
          {PRESETS.map((p) => (
            <TouchableOpacity
              key={p.value}
              style={[styles.presetBtn, budget === String(p.value) && styles.presetBtnActive]}
              onPress={() => setBudget(String(p.value))}
              activeOpacity={0.8}
            >
              <Text style={[styles.presetAmount, budget === String(p.value) && styles.presetAmountActive]}>{p.label}</Text>
              <Text style={styles.presetDesc}>{p.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Input custom */}
        <View style={styles.customWrap}>
          <Text style={styles.customLabel}>Ou saisir un montant</Text>
          <View style={styles.customInputRow}>
            <TextInput
              style={styles.customInput}
              keyboardType="numeric"
              value={budget}
              onChangeText={setBudget}
              placeholder="Ex : 250"
              placeholderTextColor={C.textDim}
            />
            <Text style={styles.customUnit}>€ / mois</Text>
          </View>
        </View>

        {/* Récap */}
        {daily && (
          <View style={styles.recap}>
            <View style={styles.recapRow}>
              <Text style={styles.recapKey}>Budget journalier</Text>
              <Text style={styles.recapVal}>{daily}€</Text>
            </View>
            <View style={styles.recapDivider} />
            <View style={styles.recapRow}>
              <Text style={styles.recapKey}>Ce que le LLM va générer</Text>
              <Text style={styles.recapVal}>4 semaines variées</Text>
            </View>
            <View style={styles.recapDivider} />
            <View style={styles.recapRow}>
              <Text style={styles.recapKey}>Compléments alimentaires</Text>
              <Text style={styles.recapVal}>Suggérés (hors budget)</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, !budget && styles.btnDisabled]}
          disabled={!budget}
          onPress={() => onNext({ monthlyFoodBudget: +budget })}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>Générer mon programme 🚀</Text>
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
  presetsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  presetBtn: { width: '47%', backgroundColor: C.bgCard, borderRadius: 16, padding: 18, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.border },
  presetBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  presetAmount: { fontSize: 22, fontWeight: '900', color: C.textSub },
  presetAmountActive: { color: C.primary },
  presetDesc: { fontSize: 12, color: C.textDim },
  customWrap: { gap: 8, marginBottom: 20 },
  customLabel: { fontSize: 13, fontWeight: '700', color: C.textSub },
  customInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bgCard, borderRadius: 14, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  customInput: { flex: 1, fontSize: 18, fontWeight: '700', color: C.white, padding: 16 },
  customUnit: { fontSize: 14, color: C.textDim, paddingRight: 16 },
  recap: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, marginBottom: 28, gap: 0, borderWidth: 1, borderColor: C.border },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  recapKey: { fontSize: 13, color: C.textSub },
  recapVal: { fontSize: 13, fontWeight: '800', color: C.white },
  recapDivider: { height: 1, backgroundColor: C.border },
  btn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 16, fontWeight: '900', color: C.white },
});
