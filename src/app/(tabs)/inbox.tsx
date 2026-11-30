import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { PressableScale } from '@/components/motion/pressable-scale';
import { EmptyState, ErrorState, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import type { InboxThread } from '@/lib/map';
import { loadInbox } from '@/lib/rides';

export default function InboxScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [loading, setLoading] = useState(Boolean(session));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (quiet?: boolean) => {
      if (!session) return;
      if (quiet !== true) setLoading(true);
      setError(null);
      try {
        setThreads(await loadInbox());
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not load messages');
      } finally {
        setLoading(false);
      }
    },
    [session],
  );

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (!session) {
    return (
      <Screen edges={['top']} header={<ScreenHeader title="Inbox" showBack={false} tone="brand" />}>
        <EmptyState
          title="Log in to read messages"
          message="Ride chats and cab coordination show up here."
          actionLabel="Log in"
          onAction={() => router.push('/(auth)/login')}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      edges={['top']}
      header={<ScreenHeader title="Inbox" showBack={false} tone="brand" />}
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true).finally(() => setRefreshing(false));
      }}
    >
      {loading ? <LoadingState label="Loading messages…" /> : null}
      {error ? <ErrorState title="Inbox unavailable" message={error} onRetry={load} /> : null}
      {!loading && !error && threads.length === 0 ? (
        <EmptyState
          title="No conversations"
          message="A chat opens when a host accepts you, or when you split a cab."
        />
      ) : null}
      {!loading && !error
        ? threads.map((thread) => (
            <PressableScale
              key={thread.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/thread/[id]', params: { id: thread.id } })}
              style={styles.row}
            >
              <View style={styles.copy}>
                <Text variant="label" numberOfLines={2}>
                  {thread.origin} → {thread.destination}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {thread.otherName ?? 'Ride chat'}
                  {thread.isSuggestion ? ' · not booked' : ''}
                </Text>
                <Text variant="bodySm" color="secondary" numberOfLines={2}>
                  {thread.lastBody ?? 'No messages yet'}
                </Text>
              </View>
              <View style={styles.meta}>
                {thread.lastAt ? (
                  <Text variant="caption" color="muted">
                    {timeAgo(thread.lastAt)}
                  </Text>
                ) : null}
                {thread.unread > 0 ? (
                  <Text variant="meta" color="accent">
                    {thread.unread}
                  </Text>
                ) : null}
              </View>
            </PressableScale>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[4],
    paddingBottom: spacing[10],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingVertical: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  copy: {
    flex: 1,
    gap: spacing[1],
  },
  meta: {
    alignItems: 'flex-end',
    gap: spacing[1],
  },
});
