import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLiveReload } from '@/components/alerts/alerts-provider';
import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { SkyBadge, vehicleFor } from '@/components/ride/sky-tile';
import { AvatarStack, Empty, ErrorNote, RowSkeleton, TabHeader, Tap, Text } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { clock, dayLabel, firstName, listNames, timeAgo } from '@/lib/format';
import { loadInboxRows, type InboxRow } from '@/lib/pages';
import { useLoad } from '@/lib/use-load';

export default function ChatsScreen() {
  const router = useRouter();
  const { profile, isPreview } = useAuth();
  const inbox = useLoad(`inbox ${profile?.id}`, async () =>
    profile ? loadInboxRows(profile) : [],
  );
  useLiveReload(inbox.reload);

  return (
    <Screen
      header={<TabHeader title="Chats" sample={isPreview} />}
      refreshing={inbox.refreshing}
      onRefresh={inbox.refresh}
    >
      {inbox.error ? <ErrorNote message={inbox.error} onRetry={inbox.retry} /> : null}
      {inbox.loading ? <RowSkeleton /> : null}
      {inbox.data && inbox.data.length > 0 ? (
        <View style={styles.group}>
          {inbox.data.map((row) => (
            <ChatRow
              key={row.id}
              row={row}
              onPress={() => router.push({ pathname: '/thread/[id]', params: { id: row.id } })}
            />
          ))}
        </View>
      ) : null}
      {inbox.data?.length === 0 ? (
        <Empty
          vehicle="scooter"
          title="No chats yet"
          message="Every ride gets its own chat. It opens when a host gives you a seat, or when you give someone else one."
          action="Find a ride"
          onAction={() => router.push('/find-ride')}
        />
      ) : null}
    </Screen>
  );
}

function ChatRow({ row, onPress }: { row: InboxRow; onPress: () => void }) {
  const names = row.people.map((person) => person.fullName);
  const who = listNames(names.map(firstName)) || row.otherName || 'Ride chat';
  const when = row.listing
    ? `${dayLabel(row.listing.departureDate)}, ${clock(row.listing.departureTime)}`
    : null;
  const unread = row.unread > 0;
  return (
    <Tap
      accessibilityLabel={`${row.destination}, with ${who}${unread ? `, ${row.unread} unread` : ''}. ${row.lastBody ?? ''}`}
      depth={0.985}
      onPress={onPress}
      style={styles.row}
    >
      {row.listing ? (
        <SkyBadge time={row.listing.departureTime} vehicle={vehicleFor(row.listing)} />
      ) : (
        <SkyBadge time="12:00" vehicle="car" />
      )}
      <View style={styles.copy}>
        <View style={styles.line}>
          <Text variant="strong" numberOfLines={1} style={styles.grow}>
            {shortPlace(row.destination)}
          </Text>
          {row.lastAt ? (
            <Text variant="tiny" color={unread ? 'ink' : 'muted'}>
              {timeAgo(row.lastAt)}
            </Text>
          ) : null}
        </View>
        <Text variant="tiny" color="muted" numberOfLines={1}>
          {row.isSuggestion
            ? `Sharing a cab with ${who}? Nothing booked`
            : [when, who].filter(Boolean).join(', ')}
        </Text>
        <View style={styles.line}>
          <Text
            variant={unread ? 'label' : 'small'}
            color={unread ? 'ink' : 'soft'}
            numberOfLines={1}
            style={styles.grow}
          >
            {row.lastBody ?? 'Say hello'}
          </Text>
          {unread ? (
            <View style={styles.unread}>
              <Text variant="tiny" maxFontSizeMultiplier={1.2}>
                {row.unread}
              </Text>
            </View>
          ) : names.length > 1 ? (
            <AvatarStack names={names} size={22} max={3} />
          ) : null}
        </View>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.xl, backgroundColor: colors.card, paddingVertical: space.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: 14,
    paddingVertical: space.md,
  },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grow: { flex: 1, minWidth: 0 },
  unread: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.taxi,
  },
});
