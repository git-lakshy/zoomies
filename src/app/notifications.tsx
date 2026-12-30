import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { noteUrl, useAlerts } from '@/components/alerts/alerts-provider';
import { noteLook, noteTitle } from '@/components/alerts/note-look';
import { Screen } from '@/components/layout/screen';
import {
  Button,
  Empty,
  ErrorNote,
  Header,
  Icon,
  IconButton,
  RowSkeleton,
  Tap,
  Text,
} from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { clockOf, dateOnly, dayLabel, timeAgo } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { Note } from '@/types/domain';

/** Several messages from one chat become a single row. */
function fold(notes: Note[]): { note: Note; times: number }[] {
  const rows: { note: Note; times: number }[] = [];
  for (const note of notes) {
    const same = rows.find(
      (row) =>
        note.type === 'NEW_MESSAGE' &&
        row.note.type === 'NEW_MESSAGE' &&
        row.note.conversationId === note.conversationId &&
        Boolean(row.note.readAt) === Boolean(note.readAt),
    );
    if (same) same.times += 1;
    else rows.push({ note, times: 1 });
  }
  return rows;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { refresh } = useAlerts();
  const alerts = useLoad('alerts', () => api().loadNotes());
  const rows = fold(alerts.data ?? []);
  const unread = rows.some((row) => !row.note.readAt);
  const now = new Date().toISOString();

  const open = (note: Note) => {
    alerts.setData((old) =>
      old.map((one) => (one.id === note.id ? { ...one, readAt: one.readAt ?? now } : one)),
    );
    if (!note.readAt)
      api()
        .markNoteRead(note.id)
        .then(refresh)
        .catch(() => undefined);
    router.push(noteUrl(note) as Href);
  };
  const readAll = () => {
    const before = alerts.data;
    alerts.setData((old) => old.map((one) => ({ ...one, readAt: one.readAt ?? now })));
    api()
      .markNotesRead()
      .then(refresh)
      .catch(() => alerts.setData(() => before ?? []));
  };

  return (
    <Screen
      header={
        <Header
          title="Alerts"
          right={
            <IconButton
              name="settings-outline"
              label="Alert settings"
              onPress={() => router.push('/alerts')}
            />
          }
        />
      }
      refreshing={alerts.refreshing}
      onRefresh={alerts.refresh}
    >
      {alerts.error ? <ErrorNote message={alerts.error} onRetry={alerts.retry} /> : null}
      {alerts.loading ? <RowSkeleton count={4} /> : null}
      {alerts.data && rows.length === 0 ? (
        <Empty
          vehicle="scooter"
          title="All quiet"
          message="You get an alert when someone asks for a seat, answers you, or writes in a chat."
        />
      ) : null}
      {unread ? (
        <Button
          label="Mark all as read"
          kind="soft"
          size="sm"
          onPage
          onPress={readAll}
          style={styles.all}
        />
      ) : null}
      {rows.map(({ note, times }, index) => {
        const look = noteLook(note.type);
        const day = dayLabel(dateOnly(new Date(note.createdAt)));
        const before = rows[index - 1]?.note.createdAt;
        const newDay = !before || dayLabel(dateOnly(new Date(before))) !== day;
        const fresh = !note.readAt;
        return (
          <View key={note.id} style={styles.item}>
            {newDay ? (
              <Text variant="label" color="soft" style={styles.day}>
                {day}
              </Text>
            ) : null}
            <Tap
              accessibilityLabel={`${fresh ? 'New. ' : ''}${noteTitle(note)}. ${note.body}`}
              depth={0.985}
              onPress={() => open(note)}
              style={[styles.row, fresh ? null : styles.read]}
            >
              <View style={[styles.icon, { backgroundColor: look.fill }]}>
                <Icon name={look.icon} size={20} color={look.ink} />
              </View>
              <View style={styles.copy}>
                <View style={styles.top}>
                  <Text variant={fresh ? 'strong' : 'body'} numberOfLines={1} style={styles.grow}>
                    {times > 1 ? `${times} new messages` : noteTitle(note)}
                  </Text>
                  <Text variant="tiny" color="muted">
                    {day === 'Today' ? timeAgo(note.createdAt) : clockOf(note.createdAt)}
                  </Text>
                </View>
                <Text variant="small" color="soft" numberOfLines={2}>
                  {note.body}
                </Text>
              </View>
            </Tap>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  all: { alignSelf: 'flex-start' },
  item: { gap: space.sm, marginBottom: -space.sm },
  day: { paddingLeft: 4, paddingTop: space.xs },
  row: {
    flexDirection: 'row',
    gap: space.md,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  read: { backgroundColor: 'transparent' },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0 },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  grow: { flex: 1 },
});
