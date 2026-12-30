import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion, ZoomIn } from 'react-native-reanimated';

import { Avatar, IconButton, Tap, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { clockOf, firstName } from '@/lib/format';
import type { ChatMessage, StudentProfile } from '@/types/domain';

import type { ReactionCount } from './reactions';

export interface Sent extends ChatMessage {
  /** Only on messages this phone has just written. */
  state?: 'sending' | 'failed';
}

const DOUBLE_TAP = 280;

export function Bubble({
  message,
  mine,
  person,
  opens,
  closes,
  reactions,
  canReact,
  nudge,
  fresh,
  onReact,
  onMenu,
  onRetry,
}: {
  message: Sent;
  mine: boolean;
  person?: StudentProfile;
  /** First and last in a run from the same person. */
  opens: boolean;
  closes: boolean;
  reactions: ReactionCount[];
  canReact: boolean;
  /** Show the add-reaction button beside it. */
  nudge: boolean;
  fresh: boolean;
  onReact: (emoji: string) => void;
  onMenu: () => void;
  onRetry: () => void;
}) {
  const still = useReducedMotion();
  const lastTap = useRef(0);
  const name = person?.fullName ?? 'Student';
  const failed = message.state === 'failed';

  const press = () => {
    if (failed) {
      onRetry();
      return;
    }
    const now = Date.now();
    if (canReact && now - lastTap.current < DOUBLE_TAP) onReact('👍');
    lastTap.current = now;
  };

  return (
    <Animated.View
      entering={fresh && !still ? FadeInDown.duration(180) : undefined}
      style={[styles.row, mine ? styles.right : null, { marginTop: opens ? space.md : 3 }]}
    >
      {mine ? null : (
        <View style={styles.face}>
          {closes ? <Avatar name={name} uri={person?.avatarUrl} size={30} /> : null}
        </View>
      )}
      <View style={[styles.stack, mine ? styles.end : null]}>
        {!mine && opens ? (
          <Text variant="tiny" color="muted" style={styles.name}>
            {firstName(name)}
          </Text>
        ) : null}
        <View style={styles.line}>
          <Tap
            accessibilityLabel={`${mine ? 'You' : firstName(name)}: ${message.body}. ${clockOf(message.createdAt)}`}
            accessibilityHint={canReact ? 'Hold to react' : undefined}
            depth={0.98}
            delayLongPress={260}
            onPress={press}
            onLongPress={failed ? undefined : onMenu}
            style={[
              styles.bubble,
              mine ? styles.mine : styles.theirs,
              mine && !opens ? styles.joinRight : null,
              !mine && !opens ? styles.joinLeft : null,
              failed ? styles.failed : null,
            ]}
          >
            <Text>{message.body}</Text>
          </Tap>
          {nudge ? (
            <IconButton
              name="happy-outline"
              label="Add a reaction"
              color={colors.inkMuted}
              onPress={onMenu}
              style={styles.smile}
            />
          ) : null}
        </View>
        {reactions.length > 0 ? (
          <View style={styles.reactions}>
            {reactions.map((one) => (
              <Animated.View key={one.emoji} entering={still ? undefined : ZoomIn.duration(160)}>
                <Tap
                  accessibilityLabel={`${one.emoji} ${one.count}`}
                  accessibilityState={{ selected: one.mine }}
                  depth={0.85}
                  hitSlop={6}
                  onPress={() => onReact(one.emoji)}
                  style={[styles.reaction, one.mine ? styles.reactionMine : null]}
                >
                  <Text style={styles.emoji}>{one.emoji}</Text>
                  {one.count > 1 ? <Text variant="tiny">{one.count}</Text> : null}
                </Tap>
              </Animated.View>
            ))}
          </View>
        ) : null}
        {closes || message.state ? (
          <Text variant="tiny" color={failed ? 'stop' : 'muted'} style={styles.time}>
            {failed
              ? 'Not sent. Tap to try again'
              : message.state === 'sending'
                ? 'Sending'
                : clockOf(message.createdAt)}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  right: { justifyContent: 'flex-end' },
  face: { width: 30, marginBottom: 19 },
  stack: { maxWidth: '80%', alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
  name: { marginLeft: 12, marginBottom: 3 },
  line: { flexDirection: 'row', alignItems: 'center' },
  bubble: { flexShrink: 1, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  mine: { backgroundColor: colors.taxi, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.card, borderBottomLeftRadius: 6 },
  joinRight: { borderTopRightRadius: 6 },
  joinLeft: { borderTopLeftRadius: 6 },
  failed: { backgroundColor: colors.stopSoft },
  smile: { width: 38, height: 38 },
  reactions: { flexDirection: 'row', gap: 4, marginTop: -7, marginHorizontal: 10 },
  reaction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 26,
    paddingHorizontal: 7,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.page,
    backgroundColor: colors.card,
  },
  reactionMine: { backgroundColor: colors.taxiSoft },
  emoji: { fontSize: 13, lineHeight: 17 },
  time: { marginTop: 3, marginHorizontal: 12 },
});
