import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { DemoStateSwitch, type DemoState } from '@/components/dev/demo-state-switch';
import { ActivityRow } from '@/components/home/activity-row';
import { Screen } from '@/components/layout/screen';
import { RideRow } from '@/components/listing/ride-row';
import {
  Avatar,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  SectionHeader,
  Text,
} from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';
import {
  activity,
  currentUser,
  getCreator,
  listings,
  MOCK_NOTICE,
  unreadNotificationCount,
} from '@/data/mock';
import { firstName, formatLongDate } from '@/lib/format';
import type { ListingRecord } from '@/lib/map';
import {
  loadListingsByIds,
  loadMyMemberships,
  loadNotifications,
  loadOwnedListings,
  suggestMatches,
  type NoteRow,
} from '@/lib/rides';
import type { TravelListing } from '@/types/domain';

export default function HomeScreen() {
  const { session } = useAuth();
  if (!session) return <PreviewHome />;
  return <LiveHome />;
}

function LiveHome() {
  const router = useRouter();
  const { profile } = useAuth();
  const [owned, setOwned] = useState<TravelListing[]>([]);
  const [joined, setJoined] = useState<TravelListing[]>([]);
  const [suggestions, setSuggestions] = useState<ListingRecord[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const [mine, memberships, inboxNotes] = await Promise.all([
        loadOwnedListings(profile.id),
        loadMyMemberships(profile.id),
        loadNotifications(),
      ]);
      const active = memberships.filter((row) => row.status === 'ACTIVE');
      const joinedListings = await loadListingsByIds(active.map((row) => row.listingId));
      const seed = mine.find((listing) => listing.status === 'OPEN') ?? joinedListings[0];
      const suggested = seed ? await suggestMatches(seed.id).catch(() => []) : [];
      setOwned(mine);
      setJoined(joinedListings);
      setSuggestions(suggested.slice(0, 3));
      setNotes(inboxNotes.slice(0, 4));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load home');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const upcoming = [...owned, ...joined].filter((listing) =>
    ['OPEN', 'FULL', 'CLOSED'].includes(listing.status),
  );
  const unread = notes.filter((note) => !note.readAt).length;

  return (
    <Screen scroll edges={['top']} contentContainerStyle={styles.content}>
      <Header name={profile?.fullName ?? 'there'} unread={unread} avatar={profile?.avatarUrl} />
      <Actions />
      {loading ? <LoadingState label="Checking your rides…" /> : null}
      {error ? <ErrorState title="Could not load home" message={error} onRetry={load} /> : null}
      {!loading && !error ? (
        <>
          <View style={styles.section}>
            <SectionHeader
              title="On your routes"
              actionLabel="Explore"
              onAction={() => router.push('/(tabs)/explore')}
            />
            {suggestions.length === 0 ? (
              <EmptyState
                title="No matches yet"
                message="Post a ride or a request and similar ones show up here."
              />
            ) : (
              suggestions.map((row) => (
                <RideRow
                  key={row.listing.id}
                  listing={row.listing}
                  name={row.creator.fullName}
                  score={row.score}
                  onPress={() =>
                    router.push({ pathname: '/listing/[id]', params: { id: row.listing.id } })
                  }
                />
              ))
            )}
          </View>
          <View style={styles.section}>
            <SectionHeader
              title="Your rides"
              actionLabel="My rides"
              onAction={() => router.push('/(tabs)/my-rides')}
            />
            {upcoming.length === 0 ? (
              <EmptyState
                title="Nothing booked"
                message="Offers you post and seats you get will sit here."
              />
            ) : (
              upcoming
                .slice(0, 4)
                .map((listing) => (
                  <RideRow
                    key={listing.id}
                    listing={listing}
                    detail={listing.creatorId === profile?.id ? 'Hosting' : 'Joined'}
                    onPress={() =>
                      router.push({ pathname: '/listing/[id]', params: { id: listing.id } })
                    }
                  />
                ))
            )}
          </View>
          <View style={styles.section}>
            <SectionHeader
              title="Latest"
              actionLabel="Alerts"
              onAction={() => router.push('/notifications')}
            />
            {notes.length === 0 ? (
              <Text variant="bodySm" color="muted">
                No requests or messages yet.
              </Text>
            ) : (
              notes.map((note) => (
                <View key={note.id} style={styles.note}>
                  <Text variant="label">{note.title}</Text>
                  <Text variant="bodySm" color="secondary" numberOfLines={2}>
                    {note.body}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function PreviewHome() {
  const router = useRouter();
  const [demoState, setDemoState] = useState<DemoState>('ready');
  const offline = demoState === 'offline';

  return (
    <Screen scroll edges={['top']} contentContainerStyle={styles.content}>
      <Header
        name={currentUser.fullName}
        unread={unreadNotificationCount}
        avatar={currentUser.avatarUrl}
      />
      <Actions disabled={offline} />
      <Text variant="caption" color="muted">
        {MOCK_NOTICE}
      </Text>
      {demoState === 'loading' ? <LoadingState label="Matching routes…" /> : null}
      {demoState === 'offline' ? (
        <ErrorState
          title="You're offline"
          message="Reconnect to see the preview."
          onRetry={() => setDemoState('ready')}
        />
      ) : null}
      {demoState === 'empty' ? (
        <EmptyState title="Your route is quiet" message="Post a ride once you log in." />
      ) : null}
      {demoState === 'ready' ? (
        <View>
          {listings.slice(0, 4).map((listing) => (
            <RideRow
              key={listing.id}
              listing={listing}
              name={getCreator(listing)?.fullName}
              onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
            />
          ))}
          <Card padded={false} style={styles.activity}>
            {activity.slice(0, 3).map((item, index) => (
              <View key={item.id}>
                {index > 0 ? <Divider /> : null}
                <ActivityRow item={item} />
              </View>
            ))}
          </Card>
        </View>
      ) : null}
      {__DEV__ ? <DemoStateSwitch value={demoState} onChange={setDemoState} /> : null}
    </Screen>
  );
}

function Header({
  name,
  unread,
  avatar,
}: {
  name: string;
  unread: number;
  avatar?: string | null;
}) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text variant="overline" color="muted">
          {APP.launchCollege.shortName} · {formatLongDate()}
        </Text>
        <Text variant="h2" numberOfLines={1}>
          {firstName(name)}
        </Text>
      </View>
      <View style={styles.headerActions}>
        <View>
          <IconButton
            name="notifications-outline"
            accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            onPress={() => router.push('/notifications')}
          />
          {unread > 0 ? <View style={styles.dot} /> : null}
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/profile')}>
          <Avatar name={name} size={40} uri={avatar} />
        </Pressable>
      </View>
    </View>
  );
}

function Actions({ disabled = false }: { disabled?: boolean }) {
  const router = useRouter();
  const items = [
    {
      label: 'Find',
      hint: 'Search a route',
      href: '/find-ride' as const,
      icon: 'search-outline' as const,
    },
    {
      label: 'Offer',
      hint: 'Spare seats',
      href: '/offer-ride' as const,
      icon: 'car-sport-outline' as const,
    },
    {
      label: 'Need a seat',
      hint: 'Not booked yet',
      href: '/looking-for-ride' as const,
      icon: 'people-outline' as const,
    },
  ];
  return (
    <View style={styles.actions}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          disabled={disabled}
          accessibilityRole="button"
          onPress={() => router.push(item.href)}
          style={({ pressed }) => [
            styles.action,
            disabled ? { opacity: 0.4 } : pressed ? { opacity: 0.6 } : null,
          ]}
        >
          <Ionicons name={item.icon} size={16} color={colors.text} />
          <Text variant="label">{item.label}</Text>
          <Text variant="caption" color="muted">
            {item.hint}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[3],
    paddingBottom: spacing[10],
    gap: spacing[5],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  headerCopy: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  action: {
    flex: 1,
    gap: 2,
    minHeight: 72,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  section: {
    gap: spacing[2],
  },
  note: {
    paddingVertical: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: 2,
  },
  activity: {
    marginTop: spacing[4],
  },
});
