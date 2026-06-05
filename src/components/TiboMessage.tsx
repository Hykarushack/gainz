import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useStore } from '../store';
import { C } from '../constants/theme';

interface Props {
  message: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { avatar: 44, font: 12 },
  md: { avatar: 56, font: 13 },
  lg: { avatar: 68, font: 14 },
};

export default function TiboMessage({ message, size = 'md' }: Props) {
  const profilePhotoUri = useStore((s) => s.profilePhotoUri);
  const s = SIZES[size];

  return (
    <View style={styles.row}>
      <View style={[styles.avatarWrap, { width: s.avatar, height: s.avatar, borderRadius: s.avatar / 2 }]}>
        {profilePhotoUri ? (
          <Image
            source={{ uri: profilePhotoUri }}
            style={{ width: s.avatar, height: s.avatar, borderRadius: s.avatar / 2 }}
            resizeMode="cover"
          />
        ) : (
          <Image
            source={require('../../assets/tibo.png')}
            style={{ width: s.avatar, height: s.avatar, borderRadius: s.avatar / 2 }}
            resizeMode="cover"
          />
        )}
      </View>

      <View style={styles.bubbleWrap}>
        <View style={styles.bubble}>
          <Text style={[styles.text, { fontSize: s.font }]}>{message}</Text>
        </View>
        <View style={styles.tail} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  avatarWrap: {
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: C.primary,
    flexShrink: 0,
  },
  bubbleWrap: { flex: 1, position: 'relative' },
  bubble: {
    backgroundColor: C.bgCard,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  tail: {
    position: 'absolute',
    left: -7,
    top: 14,
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: C.border,
  },
  text: { color: C.text, lineHeight: 20, fontWeight: '500' },
});
