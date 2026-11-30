import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { RideRow } from '@/components/listing/ride-row';
import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  ScreenHeader,
  SkeletonRows,
  Text,
} from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import {
  departureHasPassed,
  formatClock,
  formatJourneyDate,
  formatMoney,
  statusWord,
} from '@/lib/format';
import { loadListingsByIds, loadMyMemberships, loadOwnedListings, loadStudents } from '@/lib/rides';
import type { StudentProfile, TravelListing } from '@/types/domain';

type When = 'upcoming' | 'past';

function isPast(listing: TravelListing): boolean {
  return (
    listing.status === 'COMPLETED' ||
    listing.status === 'CANCELLED' ||
    departureHasPassed(listing.departureDate, listing.departureTime)
  );
}

export default function MyRidesScreen() {
  const router = useRouter();
  const { session, profile } = useAuth();
  const [when, setWhen] = useState<When>('upcoming');
  const [owned, setOwned] = useState<TravelListing[]>([]);
  const [joined, setJoined] = useState<TravelListing[]>([]);
  const [people, setPeople] = useState<Record<string, StudentProfile>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (quiet?: boolean) => {
      if (!profile) return;
      if (quiet !== true) setLoading(true);
      setError(null);
      try {
        const [mine, memberships] = await Promise.all([
          loadOwnedListings(profile.id),
          loadMyMemberships(profile.id),
        ]);
        const joinedIds = memberships
          .filter((row) => row.status === 'ACTIVE')
          .map((row) => row.listingId);
        const joinedListings = await loadListingsByIds(joinedIds);
        const riding = joinedListings.filter((listing) => listing.creatorId !== profile.id);
        const students = await loadStudents(riding.map((listing) => listing.creatorId));
        setOwned(mine);
        setJoined(riding);
        setPeople(Object.fromEntries(students.map((person) => [person.id, person])));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not load your rides');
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

  if (!session) {
    return (
      <Screen
        edges={['top']}
        header={<ScreenHeader title="My rides" showBack={false} tone="brand" />}
      >
        <EmptyState
          title="Log in to see your rides"
          message="Hosting, seats you joined, and requests live here."
          actionLabel="Log in"
          onAction={() => router.push('/(auth)/login')}
        />
      </Screen>
    );
  }

  const byDeparture = (a: TravelListing, b: TravelListing) =>
    `${a.departureDate}${a.departureTime}`.localeCompare(`${b.departureDate}${b.departureTime}`);
  const pick = (rows: TravelListing[]) =>
    rows
      .filter((listing) => (when === 'past' ? isPast(listing) : !isPast(listing)))
      .sort((a, b) => (when === 'past' ? byDeparture(b, a) : byDeparture(a, b)));
  const hosting = pick(owned.filter((listing) => listing.listingType === 'OFFER'));
  const riding = pick(joined.filter((listing) => listing.listingType === 'OFFER'));
  const looking = pick(owned.filter((listing) => listing.listingType === 'LOOKING'));
  const hero = when === 'upcoming' ? hosting[0] : undefined;
  const restHosting = hero ? hosting.slice(1) : hosting;

  const open = (id: string) => router.push({ pathname: '/listing/[id]', params: { id } });
  const personFor = (listing: TravelListing): StudentProfile | undefined =>
    listing.creatorId === profile?.id ? (profile ?? undefined) : people[listing.creatorId];

  return (
    <Screen
      scroll
      edges={['top']}
      header={<ScreenHeader title="My rides" showBack={false} tone="brand" />}
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true).finally(() => setRefreshing(false));
      }}
    >
      <View style={styles.filters}>
        <Chip label="Upcoming" selected={when === 'upcoming'} onPress={() => setWhen('upcoming')} />
        <Chip label="Past" selected={when === 'past'} onPress={() => setWhen('past')} />
      </View>
      {loading ? <SkeletonRows /> : null}
      {error ? <ErrorState title="Could not load rides" message={error} onRetry={load} /> : null}
      {!loading && !error ? (
        <>
          <Text variant="label">Hosting</Text>
          {hero ? (
            <View style={styles.hero}>
              <View style={[styles.rail, { backgroundColor: colors.offer }]} />
              <View style={styles.heroBody}>
                <Text variant="overline" color="muted">
                  Hosting
                </Text>
                <Text variant="route">{hero.origin}</Text>
                <Text variant="route" color="secondary">
                  {hero.destination}
                </Text>
                <Text
                  variant="meta"
                  style={
                    formatJourneyDate(hero.departureDate) === 'Today'
                      ? { color: colors.yellowInk }
                      : undefined
                  }
                >
                  {formatJourneyDate(hero.departureDate)} · {formatClock(hero.departureTime)}
                </Text>
                <View style={styles.heroMeta}>
                  <Text variant="caption" color="secondary">
                    {statusWord(hero.status)}
                  </Text>
                  <Text variant="meta" color="success">
                    {formatMoney(hero.listingType === 'OFFER' ? hero.expectedContribution : null)}
                  </Text>
                </View>
                <Button
                  label="Details"
                  variant="secondary"
                  size="sm"
                  onPress={() => open(hero.id)}
                />
              </View>
            </View>
          ) : null}
          {restHosting.map((listing) => (
            <RideRow
              key={listing.id}
              listing={listing}
              name={personFor(listing)?.fullName}
              course={personFor(listing)?.course}
              year={personFor(listing)?.year}
              onPress={() => open(listing.id)}
            />
          ))}
          {!hero && restHosting.length === 0 ? (
            <EmptyState
              title={when === 'past' ? 'No past rides you hosted' : 'You are not hosting'}
              message="Offer a ride when you have room."
              actionLabel="Offer seats"
              onAction={() => router.push('/offer-ride')}
            />
          ) : null}

          <Text variant="label">Riding</Text>
          {riding.length === 0 ? (
            <EmptyState
              title={when === 'past' ? 'No past seats' : 'No seat yet'}
              message="Request a seat from the board."
              actionLabel="Find a ride"
              onAction={() => router.push('/find-ride')}
            />
          ) : (
            riding.map((listing) => (
              <RideRow
                key={listing.id}
                listing={listing}
                name={personFor(listing)?.fullName}
                course={personFor(listing)?.course}
                year={personFor(listing)?.year}
                onPress={() => open(listing.id)}
              />
            ))
          )}

          <Text variant="label">Looking</Text>
          {looking.length === 0 ? (
            <EmptyState
              title={when === 'past' ? 'No past requests' : 'Not looking'}
              message="Post when you still need a seat."
              actionLabel="Need a seat"
              onAction={() => router.push('/looking-for-ride')}
            />
          ) : (
            looking.map((listing) => (
              <RideRow
                key={listing.id}
                listing={listing}
                name={personFor(listing)?.fullName}
                course={personFor(listing)?.course}
                year={personFor(listing)?.year}
                onPress={() => open(listing.id)}
              />
            ))
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[4],
    paddingBottom: spacing[10],
    gap: spacing[3],
  },
  filters: {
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
  rail: {
    width: 3,
    borderRadius: radius.xs,
  },
  heroBody: {
    flex: 1,
    gap: spacing[1],
  },
  heroMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[2],
  },
});
