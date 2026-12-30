import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Field, IconButton, Tap, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { firstName, timeAgo } from '@/lib/format';
import type { RidePage } from '@/lib/pages';
import { useAction } from '@/lib/use-action';
import { validateNote } from '@/lib/validation';
import type { BoardComment } from '@/types/domain';

/** Public questions on a ride, with the answers tucked under them. */
export function Questions({
  ride,
  me,
  onDone,
}: {
  ride: RidePage;
  me: string;
  onDone: () => Promise<void>;
}) {
  const router = useRouter();
  const { run, busy, error, setError } = useAction();
  const [body, setBody] = useState('');
  const [answering, setAnswering] = useState<BoardComment | null>(null);
  const { comments, creator, listing } = ride.detail;
  const mine = listing.creatorId === me;
  const roots = comments.filter(
    (one) => !one.parentId || !comments.some((other) => other.id === one.parentId),
  );

  const send = async () => {
    const text = body.trim();
    if (!text) return;
    const problem = validateNote(text);
    if (problem) {
      setError(problem);
      return;
    }
    const ok = await run('send', () => api().addComment(listing.id, me, text, answering?.id));
    if (!ok) return;
    setBody('');
    setAnswering(null);
    await onDone();
  };

  const line = (comment: BoardComment, nested: boolean) => (
    <View key={comment.id} style={[styles.comment, nested ? styles.nested : null]}>
      <Tap
        accessibilityLabel={`${comment.authorName}, open profile`}
        depth={0.92}
        onPress={() => router.push({ pathname: '/student/[id]', params: { id: comment.authorId } })}
      >
        <Avatar
          name={comment.authorName}
          uri={ride.writers.get(comment.authorId)?.avatarUrl}
          size={nested ? 26 : 34}
        />
      </Tap>
      <View style={styles.copy}>
        <Text variant="tiny" color="muted">
          <Text variant="tiny">{firstName(comment.authorName)}</Text>
          {comment.authorId === listing.creatorId ? ', the host' : ''}, {timeAgo(comment.createdAt)}
        </Text>
        <Text variant="small">{comment.body}</Text>
        {nested ? null : (
          <Tap
            accessibilityLabel={`Reply to ${firstName(comment.authorName)}`}
            hitSlop={10}
            onPress={() => setAnswering(comment)}
            style={styles.reply}
          >
            <Text variant="tiny" color="sign">
              Reply
            </Text>
          </Tap>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.card}>
      <Text variant="heading" accessibilityRole="header">
        Questions
      </Text>
      {roots.length === 0 ? (
        <Text variant="small" color="soft">
          {mine
            ? 'Nobody has asked anything yet.'
            : `Not sure about something? Ask here and everyone sees ${firstName(creator.fullName)}'s answer.`}
        </Text>
      ) : null}
      {roots.map((root) => (
        <View key={root.id} style={styles.thread}>
          {line(root, false)}
          {comments.filter((one) => one.parentId === root.id).map((one) => line(one, true))}
        </View>
      ))}
      <View style={styles.ask}>
        <View style={styles.copy}>
          <Field
            label={answering ? `Reply to ${firstName(answering.authorName)}` : 'Your question'}
            hideLabel={!answering}
            onCard
            value={body}
            onChangeText={setBody}
            placeholder={answering || mine ? 'Write a reply' : 'Do you stop at T2?'}
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={send}
            error={error ?? undefined}
          />
        </View>
        <IconButton
          name="arrow-up"
          label="Post"
          fill={body.trim() ? colors.taxi : colors.well}
          disabled={!body.trim() || busy !== null}
          onPress={send}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.card },
  thread: { gap: space.md },
  comment: { flexDirection: 'row', gap: space.md },
  nested: { marginLeft: 46 },
  copy: { flex: 1, minWidth: 0 },
  reply: { alignSelf: 'flex-start', paddingTop: 4 },
  ask: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs },
});
