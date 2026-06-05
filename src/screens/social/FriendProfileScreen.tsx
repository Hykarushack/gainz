import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  Image, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { supabase } from '../../services/supabase';
import { GRADE_THRESHOLDS } from '../../constants/grades';
import { C } from '../../constants/theme';
import { Friend } from '../../types';

interface Props {
  friend: Friend;
  onClose: () => void;
}

interface FriendProfile {
  username: string;
  avatar_url: string | null;
  points: number;
  grade: string;
  goal: string | null;
  weight: number | null;
  height: number | null;
  age: number | null;
}

export default function FriendProfileScreen({ friend, onClose }: Props) {
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: p }, { data: po }, { count }] = await Promise.all([
        supabase.from('profiles').select('username, avatar_url, points, grade, goal, weight, height, age').eq('id', friend.id).single(),
        supabase.from('posts' as any).select('*').eq('author_id', friend.id).order('created_at', { ascending: false }).limit(6),
        supabase.from('completed_sessions').select('*', { count: 'exact', head: true }).eq('user_id', friend.id),
      ]);
      setProfile(p as any);
      setPosts((po as any[]) ?? []);
      setCompletedCount(count ?? 0);
      setLoading(false);
    };
    load();
  }, [friend.id]);

  const gradeInfo = GRADE_THRESHOLDS.slice().reverse().find((g) => (profile?.points ?? 0) >= g.minPoints);
  const goalLabel: Record<string, string> = { bulk: 'Prise de masse', cut: 'Sèche', strength: 'Force', maintain: 'Maintien' };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.backBtn}>‹ Retour</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {/* Avatar + nom */}
          <View style={styles.heroSection}>
            <View style={styles.avatarWrap}>
              {profile?.avatar_url
                ? <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
                : <Text style={styles.avatarLetter}>{friend.username[0].toUpperCase()}</Text>
              }
            </View>
            <Text style={styles.username}>{profile?.username ?? friend.username}</Text>
            <View style={[styles.gradeBadge, { borderColor: gradeInfo?.color ?? C.primary }]}>
              <Text style={[styles.gradeText, { color: gradeInfo?.color ?? C.primary }]}>
                {profile?.grade?.toUpperCase() ?? 'BRONZE'}
              </Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{profile?.points ?? 0}</Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{completedCount}</Text>
              <Text style={styles.statLabel}>Séances</Text>
            </View>
            {profile?.goal && (
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{goalLabel[profile.goal] ?? profile.goal}</Text>
                <Text style={styles.statLabel}>Objectif</Text>
              </View>
            )}
          </View>

          {/* Infos physiques */}
          {(profile?.weight || profile?.height || profile?.age) && (
            <View style={styles.physicalCard}>
              {profile.weight && <Text style={styles.physicalItem}>⚖️  {profile.weight} kg</Text>}
              {profile.height && <Text style={styles.physicalItem}>📏  {profile.height} cm</Text>}
              {profile.age && <Text style={styles.physicalItem}>🎂  {profile.age} ans</Text>}
            </View>
          )}

          {/* Posts récents */}
          {posts.length > 0 && (
            <View style={styles.postsSection}>
              <Text style={styles.sectionTitle}>Posts récents</Text>
              {posts.map((post) => (
                <View key={post.id} style={styles.postCard}>
                  <Text style={styles.postContent} numberOfLines={3}>{post.content}</Text>
                  {post.media_url && (
                    <Image source={{ uri: post.media_url }} style={styles.postMedia} resizeMode="cover" />
                  )}
                  <Text style={styles.postTime}>{new Date(post.created_at).toLocaleDateString('fr-FR')}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  backBtn: { fontSize: 16, color: C.primary, fontWeight: '700' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  heroSection: { alignItems: 'center', gap: 12 },
  avatarWrap: { width: 90, height: 90, borderRadius: 45, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: 90, height: 90 },
  avatarLetter: { fontSize: 36, fontWeight: '900', color: C.white },
  username: { fontSize: 22, fontWeight: '900', color: C.white },
  gradeBadge: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4 },
  gradeText: { fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: C.bgCard, borderRadius: 16, padding: 16, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: C.border },
  statValue: { fontSize: 20, fontWeight: '900', color: C.white },
  statLabel: { fontSize: 11, color: C.textSub, fontWeight: '600' },
  physicalCard: { backgroundColor: C.bgCard, borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: C.border },
  physicalItem: { fontSize: 14, color: C.text },
  postsSection: { gap: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: C.textSub, letterSpacing: 1, textTransform: 'uppercase' },
  postCard: { backgroundColor: C.bgCard, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1, borderColor: C.border },
  postContent: { fontSize: 14, color: C.text, lineHeight: 20 },
  postMedia: { width: '100%', height: 160, borderRadius: 10 },
  postTime: { fontSize: 11, color: C.textDim },
});
