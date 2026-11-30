import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { EmptyState, ErrorState, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { activity as previewActivity, notifications as previewNotes } from '@/data/mock';
import { timeAgo } from '@/lib/format';
import {
  loadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NoteRow,
} from '@/lib/rides';

export default function NotificationsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [loading, setLoading] = useState(Boolean(session));
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError(null);
    try {
      setNotes(await loadNotifications());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const open = async (note: NoteRow) => {
    if (!note.readAt) {
      await markNotificationRead(note.id).catch(() => undefined);
    }
    if (note.conversationId) {
      router.push({ pathname: '/thread/[id]', params: { id: note.conversationId } });
      return;
    }
    if (note.listingId) {
      router.push({ pathname: '/listing/[id]', params: { id: note.listingId } });
    }
  };

  return (
    <Screen scroll header={<ScreenHeader title="Notifications" tone="brand" />}>
      {session ? (
        <Pressable
          accessibilityRole="button"
          onPress={async () => {
            await markAllNotificationsRead();
            load();
          }}
          style={styles.mark}
        >
          <Text variant="label" color="accent">
            Mark all read
          </Text>
        </Pressable>
      ) : null}
      {!session ? (
        <View style={styles.list}>
          <Text variant="caption" color="muted">
            Preview
          </Text>
          {previewNotes.map((note) => (
            <View key={note.id} style={styles.row}>
              <Text variant="label">{note.title}</Text>
              <Text variant="bodySm" color="secondary">
                {note.body}
              </Text>
            </View>
          ))}
          {previewActivity.slice(0, 2).map((item) => (
            <View key={item.id} style={styles.row}>
              <Text variant="label">{item.title}</Text>
              <Text variant="bodySm" color="secondary">
                {item.detail}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {loading ? <LoadingState label="Loading notifications…" /> : null}
      {error ? (
        <ErrorState title="Notifications unavailable" message={error} onRetry={load} />
      ) : null}
      {session && !loading && !error && notes.length === 0 ? (
        <EmptyState title="All quiet" message="Seat requests and messages land here." />
      ) : null}
      {session && !loading
        ? notes.map((note) => (
            <Pressable
              key={note.id}
              accessibilityRole="button"
              onPress={() => open(note)}
              style={({ pressed }) => [styles.row, pressed ? { opacity: 0.6 } : null]}
            >
              <View style={styles.titleRow}>
                <Text variant="label" style={styles.title}>
                  {note.title}
                </Text>
                <Text variant="caption" color="muted">
                  {timeAgo(note.createdAt)}
                </Text>
              </View>
              <Text variant="bodySm" color="secondary">
                {note.body}
              </Text>
              {!note.readAt ? <View style={styles.unread} /> : null}
            </Pressable>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: spacing[3],
  },
  mark: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  row: {
    gap: 2,
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    gap: spacing[3],
    alignItems: 'baseline',
  },
  title: {
    flex: 1,
  },
  unread: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginTop: spacing[1],
  },
});
