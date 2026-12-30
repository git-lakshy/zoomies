import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { SlideInUp, SlideOutUp, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, IconButton, Tap, Text } from '@/components/ui';
import { colors, layout, radius, space } from '@/constants/theme';
import type { Note } from '@/types/domain';

import { noteLook, noteTitle } from './note-look';

const STAY = 5000;

/** Drops in from the top when system notifications are off. */
export function Banner({
  note,
  onOpen,
  onClose,
}: {
  note: Note | null;
  onOpen: (note: Note) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  useEffect(() => {
    if (!note) return;
    const gone = setTimeout(onClose, STAY);
    return () => clearTimeout(gone);
  }, [note, onClose]);

  if (!note) return null;
  const look = noteLook(note.type);
  return (
    <View pointerEvents="box-none" style={[styles.dock, { paddingTop: insets.top + space.sm }]}>
      <Animated.View
        key={note.id}
        entering={still ? undefined : SlideInUp.duration(280)}
        exiting={still ? undefined : SlideOutUp.duration(180)}
        accessibilityLiveRegion="polite"
        style={styles.banner}
      >
        <Tap
          accessibilityLabel={`${noteTitle(note)}. ${note.body}`}
          onPress={() => onOpen(note)}
          style={styles.body}
        >
          <View style={[styles.icon, { backgroundColor: look.fill }]}>
            <Icon name={look.icon} size={20} color={look.ink} />
          </View>
          <View style={styles.copy}>
            <Text variant="label" color="white" numberOfLines={1}>
              {noteTitle(note)}
            </Text>
            <Text variant="tiny" numberOfLines={2} style={styles.detail}>
              {note.body}
            </Text>
          </View>
        </Tap>
        <IconButton name="close" label="Dismiss" color={colors.white} onPress={onClose} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: space.md,
  },
  banner: {
    width: '100%',
    maxWidth: layout.maxWidth - 24,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0 },
  detail: { color: '#C9CED8' },
});
