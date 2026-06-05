import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Modal, KeyboardAvoidingView, Platform, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../../store';
import { GRADE_THRESHOLDS } from '../../constants/grades';
import { C } from '../../constants/theme';
import TiboMessage from '../../components/TiboMessage';
import { Post } from '../../types';

interface Props { pointsEarned: number; workoutName?: string; onDone: () => void; }

export default function SessionResultScreen({ pointsEarned, workoutName, onDone }: Props) {
  const profile = useStore((s) => s.profile);
  const addPost = useStore((s) => s.addPost);
  const username = useStore((s) => s.username);
  const profilePhotoUri = useStore((s) => s.profilePhotoUri);
  const [showShare, setShowShare] = useState(false);
  const [postText, setPostText] = useState('');
  const [visibility, setVisibility] = useState<'friends' | 'public'>('friends');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');

  if (!profile) return null;
  const gradeInfo = GRADE_THRESHOLDS.slice().reverse().find((g) => profile.points >= g.minPoints);

  const pickMedia = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8,
      videoMaxDuration: 60,
    });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
      setMediaType(result.assets[0].type === 'video' ? 'video' : 'image');
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
      setMediaType('image');
    }
  };

  const publishPost = () => {
    const post: Post = {
      id: Date.now().toString(),
      authorId: profile.id,
      authorName: username ?? profile.id,
      authorAvatar: profilePhotoUri ?? undefined,
      content: postText.trim(),
      mediaUrl: mediaUri ?? undefined,
      mediaType: mediaUri ? mediaType : undefined,
      visibility,
      likes: [],
      createdAt: new Date().toISOString(),
      workoutTag: workoutName ?? 'Séance du jour',
    };
    addPost(post);
    setShowShare(false);
    onDone();
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Modal partage séance */}
      <Modal visible={showShare} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowShare(false)}>
                <Text style={styles.modalCancel}>Annuler</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Partager la séance</Text>
              <TouchableOpacity style={styles.modalPublishBtn} onPress={publishPost}>
                <Text style={styles.modalPublishText}>Publier</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
              {/* Tag séance automatique */}
              <View style={styles.sessionTag}>
                <Text style={styles.sessionTagIcon}>💪</Text>
                <Text style={styles.sessionTagText}>{workoutName ?? 'Séance du jour'} · +{pointsEarned} pts</Text>
              </View>

              <TextInput
                style={styles.postInput}
                placeholder="Ajoute un message... (ressenti, perf, conseil)"
                placeholderTextColor={C.textDim}
                value={postText}
                onChangeText={setPostText}
                multiline
                maxLength={500}
                autoFocus
              />

              {/* Aperçu média */}
              {mediaUri && (
                <View style={styles.mediaPreview}>
                  <Image source={{ uri: mediaUri }} style={styles.mediaImg} resizeMode="cover" />
                  {mediaType === 'video' && (
                    <View style={styles.videoBadge}><Text style={styles.videoBadgeText}>📹 Vidéo</Text></View>
                  )}
                  <TouchableOpacity style={styles.removeMedia} onPress={() => setMediaUri(null)}>
                    <Text style={styles.removeMediaText}>✕</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Boutons média */}
              <View style={styles.mediaRow}>
                <TouchableOpacity style={styles.mediaBtn} onPress={pickMedia}>
                  <Text style={styles.mediaBtnIcon}>🖼️</Text>
                  <Text style={styles.mediaBtnLabel}>Galerie</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.mediaBtn} onPress={takePhoto}>
                  <Text style={styles.mediaBtnIcon}>📷</Text>
                  <Text style={styles.mediaBtnLabel}>Caméra</Text>
                </TouchableOpacity>
              </View>

              {/* Visibilité */}
              <View style={styles.visSection}>
                <Text style={styles.visSectionTitle}>Qui peut voir ce post ?</Text>
                <View style={styles.visRow}>
                  {([['friends', '👥', 'Amis seulement'], ['public', '🌍', 'Public']] as const).map(([val, icon, label]) => (
                    <TouchableOpacity
                      key={val}
                      style={[styles.visBtn, visibility === val && styles.visBtnActive]}
                      onPress={() => setVisibility(val)}
                    >
                      <Text style={styles.visBtnIcon}>{icon}</Text>
                      <Text style={[styles.visBtnLabel, visibility === val && styles.visBtnLabelActive]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      <ScrollView contentContainerStyle={styles.container}>
        <TiboMessage message={`SÉANCE TERMINÉE ! +${pointsEarned} points. Tu gères frère 🏆`} size="lg" />

        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>🏆</Text>
          <Text style={styles.heroTitle}>GG !</Text>
          <Text style={styles.heroSub}>Séance complétée</Text>
        </View>

        <View style={styles.statsCard}>
          <StatRow label="Points gagnés" value={`+${pointsEarned}`} color={C.primary} />
          <View style={styles.divider} />
          <StatRow label="Total points" value={`${profile.points}`} />
          <View style={styles.divider} />
          <StatRow label="Grade" value={gradeInfo?.label ?? 'Bronze'} color={gradeInfo?.color} />
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.shareWorkoutBtn} onPress={() => setShowShare(true)} activeOpacity={0.85}>
            <Text style={styles.shareWorkoutIcon}>💪</Text>
            <Text style={styles.shareWorkoutText}>Partager ma séance</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.doneBtn} onPress={onDone} activeOpacity={0.85}>
            <Text style={styles.doneBtnText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color ? { color } : {}]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 24, gap: 24, paddingBottom: 40 },
  hero: { backgroundColor: C.bgCard, borderRadius: 24, padding: 32, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.border },
  heroEmoji: { fontSize: 56 },
  heroTitle: { fontSize: 36, fontWeight: '900', color: C.white },
  heroSub: { fontSize: 14, color: C.textSub },
  statsCard: { backgroundColor: C.bgCard, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.border },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  statLabel: { fontSize: 14, color: C.textSub },
  statValue: { fontSize: 16, fontWeight: '800', color: C.white },
  divider: { height: 1, backgroundColor: C.border },
  actions: { gap: 12 },
  shareWorkoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#1a0800', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.primary },
  shareWorkoutIcon: { fontSize: 20 },
  shareWorkoutText: { fontSize: 15, fontWeight: '800', color: C.primary },
  doneBtn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  doneBtnText: { fontSize: 15, fontWeight: '800', color: C.white },

  // Modal
  modalSafe: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  modalCancel: { fontSize: 15, color: C.textSub },
  modalTitle: { fontSize: 16, fontWeight: '800', color: C.white },
  modalPublishBtn: { backgroundColor: C.primary, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  modalPublishText: { fontSize: 14, fontWeight: '800', color: C.white },
  sessionTag: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 16, backgroundColor: '#1a0800', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.primary },
  sessionTagIcon: { fontSize: 20 },
  sessionTagText: { fontSize: 14, fontWeight: '700', color: C.primary },
  postInput: { fontSize: 16, color: C.white, padding: 16, minHeight: 140, textAlignVertical: 'top', lineHeight: 24 },
  visSection: { padding: 16, gap: 12 },
  visSectionTitle: { fontSize: 13, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 1 },
  mediaPreview: { margin: 16, marginTop: 0, borderRadius: 14, overflow: 'hidden', position: 'relative' },
  mediaImg: { width: '100%', height: 180 },
  videoBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  videoBadgeText: { color: C.white, fontSize: 12 },
  removeMedia: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  removeMediaText: { color: C.white, fontSize: 13, fontWeight: '700' },
  mediaRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 12 },
  mediaBtnIcon: { fontSize: 20 },
  mediaBtnLabel: { fontSize: 14, color: C.textSub, fontWeight: '600' },
  visRow: { flexDirection: 'row', gap: 10 },
  visBtn: { flex: 1, backgroundColor: C.bgCard, borderRadius: 14, padding: 14, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.border },
  visBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  visBtnIcon: { fontSize: 24 },
  visBtnLabel: { fontSize: 13, fontWeight: '700', color: C.textSub },
  visBtnLabelActive: { color: C.primary },
});
