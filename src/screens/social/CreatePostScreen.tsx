import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Image, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../../store';
import { Post, PostVisibility } from '../../types';
import { C } from '../../constants/theme';
import TiboMessage from '../../components/TiboMessage';

interface Props {
  onClose: () => void;
}

export default function CreatePostScreen({ onClose }: Props) {
  const profile = useStore((s) => s.profile);
  const addPost = useStore((s) => s.addPost);
  const username = useStore((s) => s.username);
  const profilePhotoUri = useStore((s) => s.profilePhotoUri);
  const sessionState = useStore((s) => s.sessionState);

  const [content, setContent] = useState('');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [visibility, setVisibility] = useState<PostVisibility>('friends');
  const [withWorkoutTag, setWithWorkoutTag] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8,
      videoMaxDuration: 60,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setMediaUri(asset.uri);
      setMediaType(asset.type === 'video' ? 'video' : 'image');
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission refusée', 'Autorise l\'accès à la caméra dans les paramètres.'); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
      setMediaType('image');
    }
  };

  const publish = () => {
    if (!content.trim() && !mediaUri) {
      Alert.alert('Post vide', 'Écris quelque chose ou ajoute une photo/vidéo.');
      return;
    }
    if (!profile) return;

    const post: Post = {
      id: Date.now().toString(),
      authorId: profile.id,
      authorName: username ?? profile.id,
      authorAvatar: profilePhotoUri ?? undefined,
      content: content.trim(),
      mediaUrl: mediaUri ?? undefined,
      mediaType: mediaUri ? mediaType : undefined,
      visibility,
      likes: [],
      createdAt: new Date().toISOString(),
      workoutTag: withWorkoutTag ? 'Séance du jour' : undefined,
    };

    addPost(post);
    onClose();
  };

  const canPublish = content.trim().length > 0 || mediaUri !== null;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancelBtn}>Annuler</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nouveau post</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Tibo */}
          <View style={styles.tiboSection}>
            <TiboMessage message="Partage ta progression avec ta communauté !" size="sm" />
          </View>

          {/* Texte */}
          <TextInput
            style={styles.input}
            placeholder="Qu'est-ce que tu veux partager ? Perf, ressenti, conseil..."
            placeholderTextColor={C.textDim}
            value={content}
            onChangeText={setContent}
            multiline
            maxLength={500}
            autoFocus
          />
          <Text style={styles.charCount}>{content.length}/500</Text>

          {/* Aperçu média */}
          {mediaUri && (
            <View style={styles.mediaPreview}>
              <Image source={{ uri: mediaUri }} style={styles.mediaImg} resizeMode="cover" />
              <TouchableOpacity style={styles.removeMedia} onPress={() => setMediaUri(null)}>
                <Text style={styles.removeMediaText}>✕</Text>
              </TouchableOpacity>
              {mediaType === 'video' && (
                <View style={styles.videoBadge}><Text style={styles.videoBadgeText}>📹 Vidéo</Text></View>
              )}
            </View>
          )}

          {/* Options média */}
          <View style={styles.mediaRow}>
            <TouchableOpacity style={styles.mediaBtn} onPress={pickImage}>
              <Text style={styles.mediaBtnIcon}>🖼️</Text>
              <Text style={styles.mediaBtnLabel}>Galerie</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaBtn} onPress={takePhoto}>
              <Text style={styles.mediaBtnIcon}>📷</Text>
              <Text style={styles.mediaBtnLabel}>Caméra</Text>
            </TouchableOpacity>
          </View>

          {/* Tag séance */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tag entraînement</Text>
            <TouchableOpacity
              style={[styles.tagBtn, withWorkoutTag && styles.tagBtnActive]}
              onPress={() => setWithWorkoutTag((x) => !x)}
            >
              <Text style={styles.tagBtnIcon}>💪</Text>
              <Text style={[styles.tagBtnText, withWorkoutTag && styles.tagBtnTextActive]}>
                Lié à une séance
              </Text>
              {withWorkoutTag && <Text style={styles.tagCheck}>✓</Text>}
            </TouchableOpacity>
          </View>

          {/* Visibilité */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Qui peut voir ce post ?</Text>
            <View style={styles.visibilityRow}>
              <TouchableOpacity
                style={[styles.visBtn, visibility === 'friends' && styles.visBtnActive]}
                onPress={() => setVisibility('friends')}
              >
                <Text style={styles.visBtnIcon}>👥</Text>
                <Text style={[styles.visBtnLabel, visibility === 'friends' && styles.visBtnLabelActive]}>Amis seulement</Text>
                <Text style={styles.visBtnSub}>Visible uniquement par tes amis</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.visBtn, visibility === 'public' && styles.visBtnActive]}
                onPress={() => setVisibility('public')}
              >
                <Text style={styles.visBtnIcon}>🌍</Text>
                <Text style={[styles.visBtnLabel, visibility === 'public' && styles.visBtnLabelActive]}>Public</Text>
                <Text style={styles.visBtnSub}>Visible par tout le monde</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ height: 16 }} />
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.publishBtn, !canPublish && styles.publishBtnDisabled]}
            onPress={publish}
            disabled={!canPublish}
          >
            <Text style={styles.publishBtnText}>Publier</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  cancelBtn: { fontSize: 15, color: C.textSub },
  headerTitle: { fontSize: 16, fontWeight: '800', color: C.white },
  footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: C.border },
  publishBtn: { backgroundColor: C.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  publishBtnDisabled: { opacity: 0.4 },
  publishBtnText: { fontSize: 16, fontWeight: '900', color: C.white },
  scroll: { flex: 1 },
  tiboSection: { padding: 16, paddingBottom: 8 },
  input: {
    fontSize: 16, color: C.white, padding: 16, minHeight: 120,
    textAlignVertical: 'top', lineHeight: 24,
  },
  charCount: { fontSize: 12, color: C.textDim, textAlign: 'right', paddingRight: 16, marginTop: -8 },
  mediaPreview: { margin: 16, borderRadius: 16, overflow: 'hidden', position: 'relative' },
  mediaImg: { width: '100%', height: 200 },
  removeMedia: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  removeMediaText: { color: C.white, fontSize: 14, fontWeight: '700' },
  videoBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  videoBadgeText: { color: C.white, fontSize: 12 },
  mediaRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  mediaBtnIcon: { fontSize: 20 },
  mediaBtnLabel: { fontSize: 14, color: C.textSub, fontWeight: '600' },
  section: { padding: 16, gap: 12 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 1 },
  tagBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bgCard, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border },
  tagBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  tagBtnIcon: { fontSize: 20 },
  tagBtnText: { flex: 1, fontSize: 14, color: C.textSub, fontWeight: '600' },
  tagBtnTextActive: { color: C.primary },
  tagCheck: { fontSize: 16, color: C.primary },
  visibilityRow: { gap: 10 },
  visBtn: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.border, gap: 4 },
  visBtnActive: { borderColor: C.primary, backgroundColor: '#1a0800' },
  visBtnIcon: { fontSize: 24 },
  visBtnLabel: { fontSize: 15, fontWeight: '800', color: C.textSub },
  visBtnLabelActive: { color: C.primary },
  visBtnSub: { fontSize: 12, color: C.textDim },
});
