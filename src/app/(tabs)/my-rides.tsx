import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { PressableScale } from '@/components/motion/pressable-scale';
import { RideRow } from '@/components/listing/ride-row';
import { Button, EmptyState, ErrorState, SkeletonRows, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import {
  loadListingsByIds,
  loadMyMemberships,
  loadMyRequests,
  loadOwnedListings,
  loadStudents,
  respondToRequest,
  type RideRequestRow,
} from '@/lib/rides';
import type { TravelListing } from '@/types/domain';

type Tab = 'hosting' | 'joined' | 'requests';

export default function MyRidesScreen() {
  const router = useRouter();
  const { session, profile } = useAuth();
  const [tab, setTab] = useState<Tab>('hosting');
  const [owned, setOwned] = useState<TravelListing[]>([]);
  const [joined, setJoined] = useState<TravelListing[]>([]);
  const [requests, setRequests] = useState<RideRequestRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (quiet?: boolean) => {
    if (!profile) return;
    if (quiet !== true) setLoading(true);
    setError(null);
    try {
      const [mine, memberships, allRequests] = await Promise.all([
        loadOwnedListings(profile.id),
        loadMyMemberships(profile.id),
        loadMyRequests(),
      ]);
      const joinedIds = memberships
        .filter((row) => row.status === 'ACTIVE')
        .map((row) => row.listingId);
      const joinedListings = await loadListingsByIds(joinedIds);
      const people = await loadStudents(allRequests.map((row) => row.requesterId));
      setOwned(mine);
      setJoined(joinedListings.filter((listing) => listing.creatorId !== profile.id));
      setRequests(allRequests);
      setNames(Object.fromEntries(people.map((person) => [person.id, person.fullName])));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load your rides');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const incoming = requests.filter(
    (row) => row.status === 'PENDING' && owned.some((listing) => listing.id === row.listingId),
  );
  const mine = requests.filter(
    (row) => row.requesterId === profile?.id && row.status === 'PENDING',
  );

  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    try {
      await respondToRequest(id, approve);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update that request');
    } finally {
      setBusy(null);
    }
  };

  if (!session) {
    return (
      <Screen edges={['top']}>
        <Text variant="h2">My rides</Text>
        <EmptyState
          title="Log in to see your rides"
          message="Hosting, seats you joined, and requests live here."
          actionLabel="Log in"
          onAction={() => router.push('/(auth)/login')}
        />
      </Screen>
    );
  }

  const listings = tab === 'hosting' ? owned : joined;

  return (
    <Screen
      scroll
      edges={['top']}
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true).finally(() => setRefreshing(false));
      }}
    >
      <Text variant="h2">My rides</Text>
      <View style={styles.tabs}>
        {(
          [
            ['hosting', 'Hosting'],
            ['joined', 'Joined'],
            ['requests', 'Requests'],
          ] as const
        ).map(([value, label]) => (
          <PressableScale key={value} onPress={() => setTab(value)} style={styles.tab}>
            <Text variant="label" color={tab === value ? 'accent' : 'muted'}>
              {label}
            </Text>
          </PressableScale>
        ))}
      </View>
      {loading ? <SkeletonRows /> : null}
      {error ? <ErrorState title="Could not load rides" message={error} onRetry={load} /> : null}
      {!loading && tab !== 'requests' && listings.length === 0 ? (
        <EmptyState
          title={tab === 'hosting' ? 'You are not hosting' : 'No seat yet'}
          message={
            tab === 'hosting'
              ? 'Offer a ride when you have room.'
              : 'Request a seat from the board.'
          }
          actionLabel={tab === 'hosting' ? 'Offer a ride' : 'Find a ride'}
          onAction={() => router.push(tab === 'hosting' ? '/offer-ride' : '/find-ride')}
        />
      ) : null}
      {!loading && tab !== 'requests'
        ? listings.map((listing) => (
            <RideRow
              key={listing.id}
              listing={listing}
              detail={listing.status}
              onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
            />
          ))
        : null}
      {!loading && tab === 'requests' && incoming.length === 0 && mine.length === 0 ? (
        <EmptyState
          title="No open requests"
          message="When someone asks for a seat, it shows up here."
        />
      ) : null}
      {!loading && tab === 'requests'
        ? incoming.map((row) => {
            const listing = owned.find((item) => item.id === row.listingId);
            return (
              <View key={row.id} style={styles.request}>
                <Text variant="label">{names[row.requesterId] ?? 'Student'}</Text>
                <Text variant="bodySm" color="secondary">
                  {row.passengerCount} seat{row.passengerCount === 1 ? '' : 's'}
                  {listing ? ` · ${listing.origin} → ${listing.destination}` : ''}
                </Text>
                {row.message ? (
                  <Text variant="bodySm" color="secondary">
                    {row.message}
                  </Text>
                ) : null}
                <View style={styles.actions}>
                  <Button
                    label="Accept"
                    size="sm"
                    loading={busy === row.id}
                    onPress={() => decide(row.id, true)}
                    style={styles.action}
                  />
                  <Button
                    label="Decline"
                    size="sm"
                    variant="secondary"
                    loading={busy === row.id}
                    onPress={() => decide(row.id, false)}
                    style={styles.action}
                  />
                </View>
              </View>
            );
          })
        : null}
      {!loading && tab === 'requests' && mine.length > 0 ? (
        <View style={styles.section}>
          <Text variant="label">Waiting on a host</Text>
          {mine.map((row) => (
            <Text key={row.id} variant="bodySm" color="secondary">
              {row.passengerCount} seat{row.passengerCount === 1 ? '' : 's'} requested
            </Text>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[4],
    paddingBottom: spacing[10],
    gap: spacing[4],
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
  },
  request: {
    gap: spacing[1],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  action: {
    flex: 1,
  },
  section: {
    gap: spacing[2],
    marginTop: spacing[4],
  },
});
