import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Image, SafeAreaView, Modal, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../../store';
import { supabase } from '../../services/supabase';
import { GRADE_THRESHOLDS } from '../../constants/grades';
import { C } from '../../constants/theme';
import { Friend, Message, Post } from '../../types';
import CreatePostScreen from '../social/CreatePostScreen';
import FriendProfileScreen from '../social/FriendProfileScreen';

type Tab = 'feed' | 'messages' | 'friends';

export default function SocialScreen() {
  const profile = useStore((s) => s.profile);
  const friends = useStore((s) => s.friends);
  const messages = useStore((s) => s.messages);
  const posts = useStore((s) => s.posts);
  const addMessage = useStore((s) => s.addMessage);
  const addFriend = useStore((s) => s.addFriend);
  const toggleLike = useStore((s) => s.toggleLike);
  const deletePost = useStore((s) => s.deletePost);

  const [tab, setTab] = useState<Tab>('feed');
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [msgInput, setMsgInput] = useState('');
  const [addInput, setAddInput] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<Friend | null>(null);

  const gradeColor = (grade: string) => GRADE_THRESHOLDS.find((g) => g.grade === grade)?.color ?? C.primary;

  const sendMessage = () => {
    if (!msgInput.trim() || !selectedFriend || !profile) return;
    addMessage({ id: Date.now().toString(), fromId: profile.id, toId: selectedFriend.id, content: msgInput.trim(), sentAt: new Date().toISOString() });
    setMsgInput('');
  };

  const pickAndShare = async () => {
    if (!selectedFriend || !profile) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled && result.assets[0]) {
      addMessage({ id: Date.now().toString(), fromId: profile.id, toId: selectedFriend.id, content: '', imageUrl: result.assets[0].uri, sentAt: new Date().toISOString() });
    }
  };

  // Feed visible : posts publics + posts amis si on est ami
  const friendIds = friends.map((f) => f.id);
  const visiblePosts = posts.filter((p) =>
    p.visibility === 'public' || p.authorId === profile?.id || friendIds.includes(p.authorId)
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Modal création post */}
      <Modal visible={showCreate} animationType="slide" presentationStyle="fullScreen">
        <CreatePostScreen onClose={() => setShowCreate(false)} />
      </Modal>

      {/* Profil ami */}
      <Modal visible={!!selectedProfile} animationType="slide" presentationStyle="fullScreen">
        {selectedProfile && <FriendProfileScreen friend={selectedProfile} onClose={() => setSelectedProfile(null)} />}
      </Modal>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {(['feed', 'messages', 'friends'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'feed' ? 'Feed' : t === 'messages' ? 'Messages' : 'Amis'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Feed */}
      {tab === 'feed' && (
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.createPostBtn} onPress={() => setShowCreate(true)} activeOpacity={0.85}>
            <Text style={styles.createPostIcon}>✏️</Text>
            <Text style={styles.createPostText}>Partager quelque chose...</Text>
            <Text style={styles.createPostCta}>Poster</Text>
          </TouchableOpacity>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {visiblePosts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>📣</Text>
                <Text style={styles.emptyTitle}>Aucun post pour l'instant</Text>
                <Text style={styles.emptySub}>Sois le premier à partager tes perfs !</Text>
              </View>
            ) : visiblePosts.map((post) => {
              const friend = friends.find((f) => f.id === post.authorId);
              return (
                <PostCard
                  key={post.id}
                  post={post}
                  myId={profile?.id ?? ''}
                  onLike={() => toggleLike(post.id)}
                  onDelete={() => deletePost(post.id)}
                  onAvatarPress={friend ? () => setSelectedProfile(friend) : undefined}
                />
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Messages */}
      {tab === 'messages' && !selectedFriend && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {friends.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>💬</Text>
              <Text style={styles.emptyTitle}>Aucun ami pour l'instant</Text>
              <Text style={styles.emptySub}>Ajoute des amis pour leur écrire</Text>
            </View>
          ) : friends.map((f) => (
            <TouchableOpacity key={f.id} style={styles.friendCard} onPress={() => setSelectedFriend(f)}>
              <View style={[styles.avatar, { borderColor: gradeColor(f.grade), overflow: 'hidden' }]}>
                {f.avatarUrl
                  ? <Image source={{ uri: f.avatarUrl }} style={{ width: '100%', height: '100%' }} />
                  : <Text style={styles.avatarText}>{f.username[0].toUpperCase()}</Text>
                }
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.friendName}>{f.username}</Text>
                <Text style={styles.friendGrade}>{f.grade} · {f.points} pts</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Conversation */}
      {tab === 'messages' && selectedFriend && (
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.backRow} onPress={() => setSelectedFriend(null)}>
            <Text style={styles.backBtn}>‹ {selectedFriend.username}</Text>
          </TouchableOpacity>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {messages.filter((m) => m.fromId === selectedFriend.id || m.toId === selectedFriend.id).map((m) => {
              const isOwn = m.fromId === profile?.id;
              return (
                <View key={m.id} style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
                  {m.imageUrl && <Image source={{ uri: m.imageUrl }} style={styles.msgImg} />}
                  {m.content ? <Text style={[styles.bubbleText, isOwn && styles.bubbleTextOwn]}>{m.content}</Text> : null}
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.inputRow}>
            <TouchableOpacity onPress={pickAndShare} style={styles.mediaBtn}>
              <Text style={{ fontSize: 20 }}>📷</Text>
            </TouchableOpacity>
            <TextInput style={styles.msgInput} value={msgInput} onChangeText={setMsgInput} placeholder="Message..." placeholderTextColor={C.textDim} />
            <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
              <Text style={styles.sendBtnText}>›</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Amis */}
      {tab === 'friends' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              value={addInput}
              onChangeText={setAddInput}
              placeholder="Nom d'utilisateur..."
              placeholderTextColor={C.textDim}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[styles.addBtn, !addInput.trim() && styles.addBtnDisabled]}
              disabled={!addInput.trim()}
              onPress={async () => {
                const { data } = await supabase
                  .from('profiles')
                  .select('id, username, grade, points, avatar_url')
                  .eq('username', addInput.trim())
                  .single();
                if (!data) { Alert.alert('Introuvable', 'Aucun utilisateur avec ce pseudo.'); return; }
                if (data.id === profile?.id) { Alert.alert('Oops', 'Tu ne peux pas t\'ajouter toi-même.'); return; }
                addFriend({ id: data.id, username: data.username, grade: data.grade ?? 'bronze', points: data.points ?? 0, avatarUrl: data.avatar_url ?? undefined });
                setAddInput('');
              }}
            >
              <Text style={styles.addBtnText}>Ajouter</Text>
            </TouchableOpacity>
          </View>

          {friends.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>👥</Text>
              <Text style={styles.emptyTitle}>Aucun ami</Text>
              <Text style={styles.emptySub}>Ajoute tes partenaires de training !</Text>
            </View>
          ) : friends.map((f) => (
            <TouchableOpacity key={f.id} style={styles.friendCard} onPress={() => setSelectedProfile(f)} activeOpacity={0.8}>
              <View style={[styles.avatar, { borderColor: gradeColor(f.grade), overflow: 'hidden' }]}>
                {f.avatarUrl
                  ? <Image source={{ uri: f.avatarUrl }} style={{ width: '100%', height: '100%' }} />
                  : <Text style={styles.avatarText}>{f.username[0].toUpperCase()}</Text>
                }
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.friendName}>{f.username}</Text>
                <Text style={[styles.friendGrade, { color: gradeColor(f.grade) }]}>{f.grade} · {f.points} pts</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function PostCard({ post, myId, onLike, onDelete, onAvatarPress }: { post: Post; myId: string; onLike: () => void; onDelete: () => void; onAvatarPress?: () => void }) {
  const liked = post.likes.includes(myId);
  const isOwn = post.authorId === myId;
  const username = useStore((s) => s.username);
  const profilePhotoUri = useStore((s) => s.profilePhotoUri);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);

  const timeAgo = (() => {
    const diff = Date.now() - new Date(post.createdAt).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'À l\'instant';
    if (m < 60) return `${m}min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    return `${Math.floor(h / 24)}j`;
  })();

  const openComments = async () => {
    setShowComments(true);
    setLoadingComments(true);
    const { data } = await supabase.from('comments').select('*').eq('post_id', post.id).order('created_at', { ascending: true });
    setComments(data ?? []);
    setLoadingComments(false);
  };

  const sendComment = async () => {
    if (!commentInput.trim()) return;
    const comment = {
      post_id: post.id,
      author_id: myId,
      author_name: username ?? myId,
      author_avatar: profilePhotoUri ?? null,
      content: commentInput.trim(),
    };
    const { data } = await supabase.from('comments').insert(comment).select().single();
    if (data) setComments((c) => [...c, data]);
    setCommentInput('');
  };

  const confirmDelete = () => {
    Alert.alert('Supprimer ce post ?', 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <View style={styles.postCard}>
      {/* Header */}
      <View style={styles.postHeader}>
        <TouchableOpacity style={styles.postAvatar} onPress={onAvatarPress} disabled={!onAvatarPress} activeOpacity={0.8}>
          {post.authorAvatar
            ? <Image source={{ uri: post.authorAvatar }} style={styles.postAvatarImg} />
            : <Text style={styles.postAvatarText}>{post.authorName[0]?.toUpperCase() ?? '?'}</Text>
          }
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.postAuthor}>{post.authorName}</Text>
          <Text style={styles.postTime}>{timeAgo}</Text>
        </View>
        <View style={styles.postHeaderRight}>
          <View style={styles.visibilityTag}>
            <Text style={styles.visibilityTagText}>{post.visibility === 'public' ? '🌍' : '👥'}</Text>
          </View>
          {isOwn && (
            <TouchableOpacity onPress={confirmDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteBtnText}>🗑</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tag séance */}
      {post.workoutTag && (
        <View style={styles.workoutTag}>
          <Text style={styles.workoutTagText}>💪 {post.workoutTag}</Text>
        </View>
      )}

      {/* Contenu */}
      {post.content ? <Text style={styles.postContent}>{post.content}</Text> : null}

      {/* Média */}
      {post.mediaUrl && (
        <View style={styles.postMedia}>
          <Image source={{ uri: post.mediaUrl }} style={styles.postMediaImg} resizeMode="cover" />
          {post.mediaType === 'video' && (
            <View style={styles.playOverlay}><Text style={styles.playBtn}>▶</Text></View>
          )}
        </View>
      )}

      {/* Actions */}
      <View style={styles.postActions}>
        <TouchableOpacity style={styles.likeBtn} onPress={onLike}>
          <Text style={styles.likeIcon}>{liked ? '❤️' : '🤍'}</Text>
          <Text style={[styles.likeCount, liked && styles.likeCountActive]}>{post.likes.length}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.likeBtn} onPress={openComments}>
          <Text style={styles.likeIcon}>💬</Text>
          <Text style={styles.likeCount}>{comments.length > 0 ? comments.length : ''}</Text>
        </TouchableOpacity>
      </View>

      {/* Modal commentaires */}
      <Modal visible={showComments} animationType="slide" transparent onRequestClose={() => setShowComments(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} pointerEvents="box-none">
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShowComments(false)} />
          </View>
          <View style={styles.commentsSheet}>
            <View style={styles.commentsHeader}>
              <Text style={styles.commentsTitle}>Commentaires</Text>
              <TouchableOpacity onPress={() => setShowComments(false)}>
                <Text style={styles.commentsClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.commentsList} contentContainerStyle={{ padding: 16, gap: 12 }}>
              {loadingComments
                ? <ActivityIndicator color={C.primary} />
                : comments.length === 0
                  ? <Text style={styles.noComments}>Aucun commentaire — sois le premier !</Text>
                  : comments.map((c) => (
                    <View key={c.id} style={styles.commentRow}>
                      <View style={styles.commentAvatar}>
                        {c.author_avatar
                          ? <Image source={{ uri: c.author_avatar }} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
                          : <Text style={styles.commentAvatarText}>{c.author_name[0]?.toUpperCase()}</Text>
                        }
                      </View>
                      <View style={styles.commentBubble}>
                        <Text style={styles.commentAuthor}>{c.author_name}</Text>
                        <Text style={styles.commentContent}>{c.content}</Text>
                      </View>
                    </View>
                  ))
              }
            </ScrollView>
            <View style={styles.commentInput}>
              <TextInput
                style={styles.commentTextInput}
                value={commentInput}
                onChangeText={setCommentInput}
                placeholder="Ajouter un commentaire..."
                placeholderTextColor={C.textDim}
                multiline
              />
              <TouchableOpacity
                style={[styles.commentSendBtn, !commentInput.trim() && { opacity: 0.4 }]}
                onPress={sendComment}
                disabled={!commentInput.trim()}
              >
                <Text style={styles.commentSendText}>›</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: C.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: C.textDim },
  tabTextActive: { color: C.primary, fontWeight: '800' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },

  // Créer post
  createPostBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 16, marginBottom: 0, backgroundColor: C.bgCard, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border },
  createPostIcon: { fontSize: 18 },
  createPostText: { flex: 1, fontSize: 14, color: C.textDim },
  createPostCta: { fontSize: 13, fontWeight: '800', color: C.primary },

  // Empty state
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  emptySub: { fontSize: 13, color: C.textSub, textAlign: 'center' },

  // Post card
  postCard: { backgroundColor: C.bgCard, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, paddingBottom: 10 },
  postAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  postAvatarText: { fontSize: 16, fontWeight: '900', color: C.white },
  postAvatarImg: { width: '100%', height: '100%', borderRadius: 20 },
  postAuthor: { fontSize: 14, fontWeight: '800', color: C.white },
  postTime: { fontSize: 11, color: C.textDim, marginTop: 1 },
  visibilityTag: { backgroundColor: C.bg, borderRadius: 8, padding: 6 },
  visibilityTagText: { fontSize: 14 },
  workoutTag: { marginHorizontal: 14, marginBottom: 8, backgroundColor: '#1a0800', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' },
  workoutTagText: { fontSize: 12, color: C.primary, fontWeight: '700' },
  postContent: { fontSize: 15, color: C.text, lineHeight: 22, paddingHorizontal: 14, paddingBottom: 12 },
  postMedia: { position: 'relative' },
  postMediaImg: { width: '100%', height: 220 },
  playOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  playBtn: { fontSize: 40, color: C.white },
  postHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteBtn: { padding: 4 },
  deleteBtnText: { fontSize: 16 },
  postActions: { flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: C.border, gap: 16 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  likeIcon: { fontSize: 20 },
  likeCount: { fontSize: 14, color: C.textSub, fontWeight: '600' },
  likeCountActive: { color: C.primary },
  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  commentsSheet: { backgroundColor: C.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%', borderTopWidth: 1, borderColor: C.border },
  commentsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  commentsTitle: { fontSize: 16, fontWeight: '800', color: C.white },
  commentsClose: { fontSize: 18, color: C.textDim },
  commentsList: { maxHeight: 300 },
  noComments: { color: C.textDim, fontSize: 13, textAlign: 'center', paddingVertical: 20 },
  commentRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  commentAvatarText: { fontSize: 13, fontWeight: '800', color: C.white },
  commentBubble: { flex: 1, backgroundColor: C.bg, borderRadius: 14, padding: 10, gap: 2 },
  commentAuthor: { fontSize: 12, fontWeight: '800', color: C.primary },
  commentContent: { fontSize: 14, color: C.text, lineHeight: 20 },
  commentInput: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: C.border, alignItems: 'flex-end' },
  commentTextInput: { flex: 1, backgroundColor: C.bg, color: C.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: C.border, maxHeight: 100 },
  commentSendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  commentSendText: { fontSize: 22, color: C.white, fontWeight: '900' },

  // Friends
  addRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  addInput: { flex: 1, backgroundColor: C.bgCard, color: C.white, borderRadius: 12, padding: 13, fontSize: 14, borderWidth: 1, borderColor: C.border },
  addBtn: { backgroundColor: C.primary, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { fontSize: 14, fontWeight: '800', color: C.white },
  friendCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bgCard, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.border },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.bgCardAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  avatarText: { fontSize: 18, fontWeight: '900', color: C.white },
  friendName: { fontSize: 15, fontWeight: '800', color: C.white },
  friendGrade: { fontSize: 12, color: C.textSub, marginTop: 2 },
  chevron: { fontSize: 22, color: C.textDim },

  // Messages
  backRow: { padding: 14, borderBottomWidth: 1, borderBottomColor: C.border },
  backBtn: { fontSize: 16, color: C.primary, fontWeight: '700' },
  bubble: { maxWidth: '75%', borderRadius: 18, padding: 12, marginBottom: 8 },
  bubbleOwn: { alignSelf: 'flex-end', backgroundColor: C.primary },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: C.bgCard, borderWidth: 1, borderColor: C.border },
  bubbleText: { fontSize: 14, color: C.textSub },
  bubbleTextOwn: { color: C.white },
  msgImg: { width: 200, height: 150, borderRadius: 12, marginBottom: 4 },
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.border, alignItems: 'center' },
  mediaBtn: { padding: 8 },
  msgInput: { flex: 1, backgroundColor: C.bgCard, color: C.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: C.border },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { fontSize: 22, color: C.white, fontWeight: '900' },
});
