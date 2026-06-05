import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { useStore } from '../../store';
import { supabase } from '../../services/supabase';
import { GRADE_THRESHOLDS } from '../../constants/grades';
import { C } from '../../constants/theme';

export default function ProfileScreen() {
  const profile = useStore((s) => s.profile);
  const completedSessionDates = useStore((s) => s.completedSessionDates);
  const mealRecords = useStore((s) => s.mealRecords);
  const profilePhotoUri = useStore((s) => s.profilePhotoUri);
  const setProfilePhoto = useStore((s) => s.setProfilePhoto);
  const username = useStore((s) => s.username);
  if (!profile) return null;

  // Stats diète
  const mealDone = mealRecords.filter((r) => r.status === 'done').length;
  const mealSkipped = mealRecords.filter((r) => r.status === 'skipped').length;
  const mealTotal = mealDone + mealSkipped;
  const mealRate = mealTotal > 0 ? Math.round((mealDone / mealTotal) * 100) : 0;

  // Streak diète actuel (jours consécutifs "done" jusqu'à aujourd'hui)
  let dietStreak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const rec = mealRecords.find((r) => r.date === dateStr);
    if (rec?.status === 'done') dietStreak++;
    else break;
  }

  // 30 derniers jours pour le calendrier
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (29 - i));
    const dateStr = d.toISOString().slice(0, 10);
    const rec = mealRecords.find((r) => r.date === dateStr);
    return { date: dateStr, status: rec?.status ?? null };
  });

  const uploadPhoto = async (localUri: string) => {
    const userId = profile.id;
    const path = `${userId}.jpg`;
    const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 });
    const arrayBuffer = decode(base64);
    const { error } = await supabase.storage
      .from('avatar')
      .upload(path, arrayBuffer, { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('avatar').getPublicUrl(path);
    await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', userId);
    setProfilePhoto(data.publicUrl);
  };

  const changePhoto = () => {
    Alert.alert('Photo de profil', 'Choisir depuis...', [
      {
        text: 'Galerie',
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
          if (!result.canceled) {
            try { await uploadPhoto(result.assets[0].uri); }
            catch (e: any) { Alert.alert('Erreur upload', e?.message ?? String(e)); }
          }
        },
      },
      {
        text: 'Caméra',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) return;
          const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
          if (!result.canceled) {
            try { await uploadPhoto(result.assets[0].uri); }
            catch (e: any) { Alert.alert('Erreur upload', e?.message ?? String(e)); }
          }
        },
      },
      profilePhotoUri ? {
        text: 'Supprimer la photo',
        style: 'destructive' as const,
        onPress: () => { setProfilePhoto(''); supabase.from('profiles').update({ avatar_url: null }).eq('id', profile.id); },
      } : { text: 'Annuler', style: 'cancel' as const },
    ]);
  };

  const gradeIndex = GRADE_THRESHOLDS.findIndex((g) => g.grade === profile.grade);
  const currentGrade = GRADE_THRESHOLDS[gradeIndex] ?? GRADE_THRESHOLDS[0];
  const nextGrade = GRADE_THRESHOLDS[gradeIndex + 1];
  const progress = nextGrade
    ? (profile.points - currentGrade.minPoints) / (nextGrade.minPoints - currentGrade.minPoints)
    : 1;

  const goalLabel = { bulk: 'Prise de masse', cut: 'Sèche', strength: 'Force', maintain: 'Maintien' }[profile.goal] ?? '';
  const metaLabel = { slow: 'Lent', normal: 'Normal', fast: 'Rapide' }[profile.metabolism] ?? '';
  const sessionsThisMonth = completedSessionDates.filter((d) => {
    const date = new Date(d);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Hero profil */}
        <View style={styles.hero}>
          <TouchableOpacity onPress={changePhoto} activeOpacity={0.8}>
            <View style={styles.avatarWrap}>
              <Image
                source={profilePhotoUri ? { uri: profilePhotoUri } : require('../../../assets/tibo.png')}
                style={styles.avatar}
              />
              <View style={styles.avatarEditBadge}>
                <Text style={styles.avatarEditIcon}>📷</Text>
              </View>
            </View>
          </TouchableOpacity>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{username ?? 'Mon Profil'}</Text>
            <Text style={styles.heroSub}>{profile.weight}kg · {profile.height}cm · {profile.age} ans</Text>
            <TouchableOpacity onPress={changePhoto}>
              <Text style={styles.changePhotoBtn}>
                {profilePhotoUri ? 'Changer la photo' : 'Ajouter une photo'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Grade card */}
        <View style={styles.section}>
          <View style={styles.gradeCard}>
            <View style={styles.gradeTop}>
              <View>
                <Text style={styles.gradeLabel}>Grade actuel</Text>
                <Text style={[styles.gradeName, { color: currentGrade.color }]}>{currentGrade.label}</Text>
              </View>
              <View style={styles.pointsBadge}>
                <Text style={styles.pointsValue}>{profile.points}</Text>
                <Text style={styles.pointsLabel}>points</Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, {
                width: `${Math.round(Math.min(progress, 1) * 100)}%` as any,
                backgroundColor: currentGrade.color
              }]} />
            </View>
            <View style={styles.gradeFooter}>
              <Text style={styles.gradeFooterText}>
                {nextGrade
                  ? `${nextGrade.minPoints - profile.points} pts pour atteindre ${nextGrade.label}`
                  : 'Rang maximum atteint 🏆'}
              </Text>
              <Text style={styles.gradeFooterPct}>{Math.round(progress * 100)}%</Text>
            </View>

            {/* Tous les grades */}
            <View style={styles.gradeRow}>
              {GRADE_THRESHOLDS.map((g, i) => (
                <View key={g.grade} style={styles.gradeStep}>
                  <View style={[styles.gradeDot, {
                    backgroundColor: profile.points >= g.minPoints ? g.color : C.border,
                    borderColor: g.grade === currentGrade.grade ? g.color : 'transparent',
                  }]} />
                  <Text style={[styles.gradeDotLabel, { color: profile.points >= g.minPoints ? g.color : C.textDim }]}>
                    {g.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Stats rapides */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stats</Text>
          <View style={styles.statsGrid}>
            <StatCard emoji="💪" label="Séances ce mois" value={String(sessionsThisMonth)} />
            <StatCard emoji="🏅" label="Total séances" value={String(completedSessionDates.length)} />
            <StatCard emoji="🎯" label="Objectif" value={goalLabel} />
            <StatCard emoji="⚡" label="Métabolisme" value={metaLabel} />
            <StatCard emoji="🍽️" label="Budget bouffe" value={`${profile.monthlyFoodBudget}€/mois`} />
            <StatCard emoji="🍕" label="Cheat meals" value={`${profile.cheatMealsPerWeek}/sem`} />
          </View>
        </View>

        {/* Planning */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Planning</Text>
          <View style={styles.planningCard}>
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day, i) => {
              const isTraining = profile.trainingDays.includes(i);
              return (
                <View key={i} style={[styles.dayPill, isTraining && styles.dayPillActive]}>
                  <Text style={[styles.dayPillText, isTraining && styles.dayPillTextActive]}>{day}</Text>
                  {isTraining && <View style={styles.dayDot} />}
                </View>
              );
            })}
          </View>
          <View style={styles.timeCard}>
            <Text style={styles.timeLabel}>Heure d'entraînement</Text>
            <Text style={styles.timeValue}>
              {String(profile.trainingHour).padStart(2, '0')}:{String(profile.trainingMinute).padStart(2, '0')}
            </Text>
          </View>
        </View>

        {/* Diète */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Diète</Text>
          <View style={styles.dietCard}>
            {/* Stats rapides */}
            <View style={styles.dietStatsRow}>
              <View style={styles.dietStat}>
                <Text style={[styles.dietStatVal, { color: C.green }]}>{mealDone}</Text>
                <Text style={styles.dietStatLabel}>Jours respectés</Text>
              </View>
              <View style={styles.dietDivider} />
              <View style={styles.dietStat}>
                <Text style={[styles.dietStatVal, { color: '#ef4444' }]}>{mealSkipped}</Text>
                <Text style={styles.dietStatLabel}>Jours non respectés</Text>
              </View>
              <View style={styles.dietDivider} />
              <View style={styles.dietStat}>
                <Text style={[styles.dietStatVal, { color: C.primary }]}>{mealRate}%</Text>
                <Text style={styles.dietStatLabel}>Taux de réussite</Text>
              </View>
            </View>

            {/* Streak */}
            <View style={styles.streakRow}>
              <Text style={styles.streakLabel}>🔥 Streak actuel</Text>
              <Text style={styles.streakVal}>{dietStreak} jour{dietStreak > 1 ? 's' : ''}</Text>
            </View>

            {/* Barre de progression globale */}
            <View style={styles.dietProgress}>
              <View style={styles.dietProgressTrack}>
                <View style={[styles.dietProgressFill, { width: `${mealRate}%` as any }]} />
              </View>
              <Text style={styles.dietProgressLabel}>{mealRate}% de conformité sur {mealTotal} jours suivis</Text>
            </View>

            {/* Calendrier 30 derniers jours */}
            <Text style={styles.calLabel}>30 derniers jours</Text>
            <View style={styles.calendar}>
              {last30.map((day, i) => (
                <View
                  key={i}
                  style={[
                    styles.calDay,
                    day.status === 'done' && styles.calDayDone,
                    day.status === 'skipped' && styles.calDaySkipped,
                  ]}
                >
                  {day.status === 'done' && <Text style={styles.calDayIcon}>✓</Text>}
                  {day.status === 'skipped' && <Text style={styles.calDayIcon}>✕</Text>}
                </View>
              ))}
            </View>
            <View style={styles.calLegend}>
              <View style={styles.calLegendItem}>
                <View style={[styles.calLegendDot, { backgroundColor: '#22c55e33', borderColor: C.green }]} />
                <Text style={styles.calLegendText}>Respecté</Text>
              </View>
              <View style={styles.calLegendItem}>
                <View style={[styles.calLegendDot, { backgroundColor: '#ef444433', borderColor: '#ef4444' }]} />
                <Text style={styles.calLegendText}>Non respecté</Text>
              </View>
              <View style={styles.calLegendItem}>
                <View style={[styles.calLegendDot, { backgroundColor: C.bgCardAlt }]} />
                <Text style={styles.calLegendText}>Non renseigné</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, paddingBottom: 8 },
  avatarWrap: { width: 80, height: 80, borderRadius: 40, overflow: 'hidden', borderWidth: 3, borderColor: C.primary, position: 'relative' },
  avatar: { width: '100%', height: '100%' },
  avatarEditBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: C.primary, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  avatarEditIcon: { fontSize: 12 },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 22, fontWeight: '900', color: C.white },
  heroSub: { fontSize: 13, color: C.textSub, marginTop: 3 },
  changePhotoBtn: { fontSize: 13, color: C.primary, fontWeight: '700', marginTop: 6 },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.white, marginBottom: 12 },

  // Grade
  gradeCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.border, gap: 14 },
  gradeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  gradeLabel: { fontSize: 12, color: C.textSub, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  gradeName: { fontSize: 28, fontWeight: '900', marginTop: 2 },
  pointsBadge: { backgroundColor: C.bg, borderRadius: 14, padding: 12, alignItems: 'center', minWidth: 70 },
  pointsValue: { fontSize: 22, fontWeight: '900', color: C.primary },
  pointsLabel: { fontSize: 11, color: C.textSub, marginTop: 1 },
  progressTrack: { height: 8, backgroundColor: C.bg, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  gradeFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  gradeFooterText: { fontSize: 12, color: C.textSub },
  gradeFooterPct: { fontSize: 12, color: C.textDim },
  gradeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 },
  gradeStep: { alignItems: 'center', gap: 4 },
  gradeDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  gradeDotLabel: { fontSize: 10, fontWeight: '700' },

  // Stats
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, width: '47%', gap: 4, borderWidth: 1, borderColor: C.border },
  statEmoji: { fontSize: 24 },
  statValue: { fontSize: 16, fontWeight: '800', color: C.white, marginTop: 4 },
  statLabel: { fontSize: 11, color: C.textSub },

  // Planning
  planningCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.bgCard, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border, marginBottom: 10 },
  dayPill: { alignItems: 'center', gap: 6, flex: 1 },
  dayPillActive: {},
  dayPillText: { fontSize: 11, fontWeight: '600', color: C.textDim },
  dayPillTextActive: { color: C.primary, fontWeight: '800' },
  dayDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.primary },
  timeCard: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border },
  timeLabel: { fontSize: 14, color: C.textSub, fontWeight: '600' },
  timeValue: { fontSize: 24, fontWeight: '900', color: C.white },

  // Diète
  dietCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.border, gap: 16 },
  dietStatsRow: { flexDirection: 'row', alignItems: 'center' },
  dietStat: { flex: 1, alignItems: 'center', gap: 4 },
  dietStatVal: { fontSize: 24, fontWeight: '900' },
  dietStatLabel: { fontSize: 10, color: C.textSub, textAlign: 'center' },
  dietDivider: { width: 1, height: 40, backgroundColor: C.border },
  streakRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.bg, borderRadius: 12, padding: 12 },
  streakLabel: { fontSize: 14, fontWeight: '700', color: C.text },
  streakVal: { fontSize: 18, fontWeight: '900', color: C.primary },
  dietProgress: { gap: 6 },
  dietProgressTrack: { height: 8, backgroundColor: C.bg, borderRadius: 4, overflow: 'hidden' },
  dietProgressFill: { height: '100%', backgroundColor: C.green, borderRadius: 4 },
  dietProgressLabel: { fontSize: 11, color: C.textSub },
  calLabel: { fontSize: 12, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 1 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  calDay: { width: 26, height: 26, borderRadius: 6, backgroundColor: C.bgCardAlt, alignItems: 'center', justifyContent: 'center' },
  calDayDone: { backgroundColor: '#22c55e22', borderWidth: 1, borderColor: C.green },
  calDaySkipped: { backgroundColor: '#ef444422', borderWidth: 1, borderColor: '#ef4444' },
  calDayIcon: { fontSize: 10, fontWeight: '900' },
  calLegend: { flexDirection: 'row', gap: 16 },
  calLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  calLegendDot: { width: 12, height: 12, borderRadius: 3, borderWidth: 1 },
  calLegendText: { fontSize: 11, color: C.textDim },
});
