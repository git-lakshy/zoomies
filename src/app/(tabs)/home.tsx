import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { DemoStateSwitch, type DemoState } from '@/components/dev/demo-state-switch';
import { ActivityRow } from '@/components/home/activity-row';
import { Screen } from '@/components/layout/screen';
import { RideRow } from '@/components/listing/ride-row';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  SkeletonRows,
  SectionHeader,
  Text,
} from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, layout, radius, spacing } from '@/constants/theme';
import {
  activity,
  currentUser,
  getCreator,
  listings,
  MOCK_NOTICE,
  unreadNotificationCount,
} from '@/data/mock';
import {
  countLabel,
  departureHasPassed,
  firstName,
  formatClock,
  formatJourneyDate,
  formatLongDate,
  formatMoney,
  statusWord,
} from '@/lib/format';
import { groupNotes } from '@/lib/notes';
import type { ListingRecord } from '@/lib/map';
import {
  loadListingsByIds,
  loadMyMemberships,
  loadMyRequests,
  loadNotifications,
  loadOwnedListings,
  loadInbox,
  loadStudents,
  respondToRequest,
  suggestMatches,
  type NoteRow,
  type RideRequestRow,
} from '@/lib/rides';
import type { StudentProfile, TravelListing } from '@/types/domain';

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
  const [requests, setRequests] = useState<RideRequestRow[]>([]);
  const [people, setPeople] = useState<Record<string, StudentProfile>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [declineId, setDeclineId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(
    async (quiet?: boolean) => {
      if (!profile) return;
      if (quiet !== true) setLoading(true);
      setError(null);
      try {
        const [mine, memberships, inboxNotes, incoming] = await Promise.all([
          loadOwnedListings(profile.id),
          loadMyMemberships(profile.id),
          loadNotifications(),
          loadMyRequests(),
        ]);
        const active = memberships.filter((row) => row.status === 'ACTIVE');
        const joinedListings = await loadListingsByIds(active.map((row) => row.listingId));
        const ownedIds = new Set(mine.map((listing) => listing.id));
        const pending = incoming.filter(
          (row) => row.status === 'PENDING' && ownedIds.has(row.listingId),
        );
        const students = await loadStudents(pending.map((row) => row.requesterId));
        const seed = mine.find((listing) => listing.status === 'OPEN') ?? joinedListings[0];
        const suggested = seed ? await suggestMatches(seed.id).catch(() => []) : [];
        setOwned(mine);
        setJoined(joinedListings);
        setSuggestions(suggested.slice(0, 3));
        setNotes(inboxNotes);
        setRequests(pending);
        setPeople(Object.fromEntries(students.map((person) => [person.id, person])));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not load home');
      } finally {
        setLoading(false);
      }
    },
    [profile],
  );

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const inFlight = useRef(false);
  const decide = async (id: string, approve: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(id);
    setActionError(null);
    try {
      await respondToRequest(id, approve);
      setDeclineId(null);
      await load(true);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not update that request');
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  };

  const upcoming = [...owned, ...joined]
    .filter(
      (listing) =>
        ['OPEN', 'FULL', 'CLOSED'].includes(listing.status) &&
        !departureHasPassed(listing.departureDate, listing.departureTime),
    )
    .sort((a, b) =>
      `${a.departureDate}${a.departureTime}`.localeCompare(`${b.departureDate}${b.departureTime}`),
    );
  const next = upcoming[0];
  const unread = notes.filter((note) => !note.readAt).length;
  const latest = groupNotes(notes).slice(0, 4);

  return (
    <Screen
      scroll
      edges={['top']}
      header={
        <Header name={profile?.fullName ?? 'there'} unread={unread} avatar={profile?.avatarUrl} />
      }
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true).finally(() => setRefreshing(false));
      }}
    >
      <Actions />
      {loading ? <SkeletonRows /> : null}
      {error ? <ErrorState title="Could not load home" message={error} onRetry={load} /> : null}
      {!loading && !error ? (
        <>
          <View style={styles.section}>
            {next ? (
              <NextRide
                listing={next}
                mine={next.creatorId === profile?.id}
                onDetails={() =>
                  router.push({ pathname: '/listing/[id]', params: { id: next.id } })
                }
                onChat={async () => {
                  const threads = await loadInbox().catch(() => []);
                  const match = threads.find((thread) => thread.listingId === next.id);
                  if (match) {
                    router.push({ pathname: '/thread/[id]', params: { id: match.id } });
                    return;
                  }
                  router.push('/(tabs)/inbox');
                }}
              />
            ) : (
              <EmptyState
                title="No ride coming up"
                message="Offer a seat when you have one."
                actionLabel="Offer seats"
                onAction={() => router.push('/offer-ride')}
              />
            )}
          </View>
          <View style={styles.section}>
            <SectionHeader title="Needs you" />
            {requests.length === 0 ? (
              <EmptyState
                title="No open requests"
                message="New asks for your seats show up here."
              />
            ) : (
              requests.map((request) => {
                const listing = owned.find((item) => item.id === request.listingId);
                const person = people[request.requesterId];
                const who = person?.fullName ?? 'A student';
                return (
                  <View key={request.id} style={styles.note}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        router.push({
                          pathname: '/listing/[id]',
                          params: { id: request.listingId },
                        })
                      }
                      style={styles.person}
                    >
                      <Avatar name={who} size={40} uri={person?.avatarUrl} />
                      <View style={styles.personCopy}>
                        <Text variant="label" numberOfLines={1}>
                          {[who, person?.course, person?.year != null ? `Yr ${person.year}` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                        <Text variant="bodySm" color="secondary">
                          Asked for {countLabel(request.passengerCount, 'seat')}
                          {listing ? ` · ${listing.origin} → ${listing.destination}` : ''}
                        </Text>
                      </View>
                    </Pressable>
                    <View style={styles.requestActions}>
                      <Button
                        label="Decline"
                        variant="secondary"
                        size="compact"
                        hitSlop={spacing[1]}
                        loading={busy === request.id && declineId === request.id}
                        disabled={busy != null}
                        onPress={() => {
                          setActionError(null);
                          setDeclineId(request.id);
                        }}
                        style={styles.requestButton}
                      />
                      <Button
                        label="Accept"
                        variant="primary"
                        size="compact"
                        hitSlop={spacing[1]}
                        loading={busy === request.id && declineId == null}
                        disabled={busy != null}
                        onPress={() => decide(request.id, true)}
                        style={styles.requestButton}
                      />
                    </View>
                  </View>
                );
              })
            )}
            {actionError && declineId == null ? (
              <Text variant="caption" color="danger">
                {actionError}
              </Text>
            ) : null}
          </View>
          <View style={styles.section}>
            <SectionHeader
              title="On your routes"
              actionLabel="Explore"
              onAction={() => router.push('/(tabs)/explore')}
            />
            {suggestions.length === 0 ? (
              <EmptyState
                title="No similar rides yet"
                message={
                  next
                    ? `Nothing else is posted on ${next.origin} to ${next.destination}.`
                    : 'Post a ride and matches for that route show up here.'
                }
                actionLabel="Save a route"
                onAction={() =>
                  router.push({
                    pathname: '/offer-ride',
                    params: next
                      ? { origin: next.origin, destination: next.destination }
                      : undefined,
                  })
                }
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
              title="Latest"
              actionLabel="Alerts"
              onAction={() => router.push('/notifications')}
            />
            {latest.length === 0 ? (
              <Text variant="bodySm" color="muted">
                No requests or messages yet.
              </Text>
            ) : (
              latest.map(({ note, count }) => (
                <View key={note.id} style={styles.note}>
                  <Text variant="label">
                    {note.title}
                    {count > 1 ? ` · ${count}` : ''}
                  </Text>
                  <Text variant="bodySm" color="secondary" numberOfLines={2}>
                    {note.body}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
      <ConfirmDialog
        visible={declineId != null}
        title="Decline this request?"
        message="They stay off the ride. They can ask again."
        confirmLabel="Decline"
        cancelLabel="Keep request"
        destructive
        loading={busy != null && declineId != null}
        error={actionError}
        onCancel={() => {
          if (busy) return;
          setDeclineId(null);
          setActionError(null);
        }}
        onConfirm={() => {
          if (declineId) void decide(declineId, false);
        }}
      />
    </Screen>
  );
}

function PreviewHome() {
  const router = useRouter();
  const [demoState, setDemoState] = useState<DemoState>('ready');
  const offline = demoState === 'offline';

  return (
    <Screen
      scroll
      edges={['top']}
      header={
        <Header
          name={currentUser.fullName}
          unread={unreadNotificationCount}
          avatar={currentUser.avatarUrl}
        />
      }
      contentContainerStyle={styles.content}
    >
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
        <Text variant="overline" color="inverse">
          {APP.launchCollege.shortName} · {formatLongDate()}
        </Text>
        <Text variant="h2" color="inverse" numberOfLines={1}>
          {firstName(name)}
        </Text>
      </View>
      <View style={styles.headerActions}>
        <View>
          <IconButton
            name="notifications-outline"
            variant="inverse"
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
  const pair = [
    { label: 'Offer seats', href: '/offer-ride' as const },
    { label: 'Need a seat', href: '/looking-for-ride' as const },
  ];
  return (
    <View style={styles.actions}>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Where to?"
        onPress={() => router.push('/find-ride')}
        style={({ pressed }) => [
          styles.find,
          disabled ? { opacity: 0.4 } : pressed ? { backgroundColor: colors.neutralSoft } : null,
        ]}
      >
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <View>
          <Text variant="label">Where to?</Text>
          <Text variant="caption" color="muted">
            Airport, Majestic, campus
          </Text>
        </View>
      </Pressable>
      <View style={styles.pair}>
        {pair.map((item) => (
          <Button
            key={item.label}
            label={item.label}
            variant={item.label === 'Offer seats' ? 'highlight' : 'secondary'}
            size="sm"
            disabled={disabled}
            onPress={() => router.push(item.href)}
            style={styles.requestButton}
          />
        ))}
      </View>
    </View>
  );
}

function rideRole(listing: TravelListing, mine: boolean): string {
  if (listing.listingType === 'LOOKING') return 'Looking';
  return mine ? 'Hosting' : 'You have a seat';
}

function NextRide({
  listing,
  mine,
  onDetails,
  onChat,
}: {
  listing: TravelListing;
  mine: boolean;
  onDetails: () => void;
  onChat: () => void;
}) {
  const offer = listing.listingType === 'OFFER';
  const fare = offer ? listing.expectedContribution : listing.budget;
  return (
    <View style={styles.hero}>
      <View style={[styles.heroRail, { backgroundColor: offer ? colors.offer : colors.looking }]} />
      <View style={styles.heroBody}>
        <Text variant="overline" color="muted">
          Next ride
        </Text>
        <Text variant="route">{listing.origin}</Text>
        <Text variant="route" color="secondary">
          {listing.destination}
        </Text>
        <Text
          variant="meta"
          style={
            formatJourneyDate(listing.departureDate) === 'Today'
              ? { color: colors.yellowInk }
              : undefined
          }
        >
          {formatJourneyDate(listing.departureDate)} · {formatClock(listing.departureTime)}
        </Text>
        <View style={styles.heroMeta}>
          <Text variant="caption" color="secondary">
            {rideRole(listing, mine)} · {statusWord(listing.status)}
          </Text>
          <Text variant="meta" color={offer ? 'success' : 'muted'}>
            {offer ? formatMoney(fare) : '~'}
          </Text>
        </View>
        <View style={styles.pair}>
          <Button
            label="Open chat"
            variant="secondary"
            size="sm"
            onPress={onChat}
            style={styles.requestButton}
          />
          <Button
            label="Details"
            variant="secondary"
            size="sm"
            onPress={onDetails}
            style={styles.requestButton}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[3],
    paddingBottom: spacing[10],
    gap: spacing[6],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.accent,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing[3],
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
    top: spacing[2],
    right: spacing[2],
    width: spacing[2],
    height: spacing[2],
    borderRadius: radius.sm,
    backgroundColor: colors.yellow,
  },
  actions: {
    gap: spacing[2],
  },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: spacing[12] + spacing[2],
    paddingHorizontal: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
  },
  pair: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  hero: {
    flexDirection: 'row',
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  heroRail: {
    width: 3,
    borderRadius: radius.xs,
  },
  heroBody: {
    flex: 1,
    gap: spacing[1],
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  personCopy: {
    flex: 1,
    gap: spacing[1],
  },
  section: {
    gap: spacing[2],
  },
  note: {
    paddingVertical: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing[2],
  },
  requestActions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  requestButton: {
    flex: 1,
  },
  activity: {
    marginTop: spacing[4],
  },
});
