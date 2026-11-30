import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { DemoStateSwitch, type DemoState } from '@/components/dev/demo-state-switch';
import { TRANSPORT_OPTIONS } from '@/components/find-ride/transport-options';
import { Screen } from '@/components/layout/screen';
import { RideRow } from '@/components/listing/ride-row';
import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  OptionGroup,
  ScreenHeader,
  Text,
  type OptionGroupOption,
} from '@/components/ui';
import { foldPlace, PLACES, resolvePlace } from '@/constants/places';
import { colors, radius, spacing } from '@/constants/theme';
import { listings, MOCK_NOTICE, studentsById } from '@/data/mock';
import { formatJourneyDate } from '@/lib/format';
import type { ListingRecord } from '@/lib/map';
import { searchRides } from '@/lib/rides';
import {
  buildSearchResults,
  listingMatchesTransport,
  timeWindowLabel,
  type ResultSort,
  type RideSearchQuery,
  type TransportFilter,
} from '@/lib/search';

function matchedPlace(typed: string) {
  const trimmed = typed.trim();
  if (!trimmed) return null;
  const id = resolvePlace(trimmed);
  return PLACES.find((item) => item.id === id) ?? null;
}

function shownPlace(typed: string): string {
  return matchedPlace(typed)?.name ?? typed;
}

function spelledMatch(typed: string): string | null {
  const trimmed = typed.trim();
  const place = matchedPlace(trimmed);
  if (!place) return null;
  const folded = foldPlace(trimmed);
  const known = [place.name, ...place.aliases].some((alias) => foldPlace(alias) === folded);
  if (known) return null;
  const codes = place.aliases
    .filter((alias) => alias.length <= 3)
    .map((alias) => alias.toUpperCase());
  const suffix = codes.length > 0 ? ` (${codes.join(', ')})` : '';
  return `You typed '${trimmed}'. Showing ${place.name}${suffix}`;
}

const SORT_OPTIONS: OptionGroupOption<ResultSort>[] = [
  { value: 'MATCH', label: 'Best match' },
  { value: 'TIME', label: 'Soonest' },
];

export function ResultsView({ query }: { query: RideSearchQuery }) {
  const router = useRouter();
  const { session } = useAuth();
  const [rows, setRows] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(session));
  const [error, setError] = useState<string | null>(null);
  const [demoState, setDemoState] = useState<DemoState>('ready');
  const [transport, setTransport] = useState<TransportFilter>(query.transport);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<ResultSort>('MATCH');
  const [attempt, setAttempt] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const {
    origin,
    destination,
    date,
    flexDays,
    timeWindow,
    travellers,
    transport: queryTransport,
    maxBudget,
  } = query;

  useEffect(() => {
    if (!session) return;
    let live = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchRides(
        {
          origin,
          destination,
          date,
          flexDays,
          timeWindow,
          travellers,
          transport: queryTransport,
          maxBudget,
        },
        { limit: 20, offset: 0 },
      )
        .then((found) => {
          if (!live) return;
          setRows(found);
          setHasMore(found.length === 20);
        })
        .catch((caught) => {
          if (live) setError(caught instanceof Error ? caught.message : 'Search failed');
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    }, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [
    session,
    attempt,
    origin,
    destination,
    date,
    flexDays,
    timeWindow,
    travellers,
    queryTransport,
    maxBudget,
  ]);

  const preview: ListingRecord[] = session
    ? []
    : buildSearchResults(query, listings, studentsById).map((result) => ({
        listing: result.listing,
        creator: studentsById[result.listing.creatorId] ?? {
          id: result.listing.creatorId,
          fullName: 'Student',
          collegeId: null,
          verificationStatus: 'VERIFIED',
          createdAt: result.listing.createdAt,
        },
        score: result.score,
        reasons: result.reasons,
        kind: result.kind,
        interestCount: 0,
        commentCount: 0,
        viewerInterested: false,
        hot: 0,
      }));

  const source = session ? rows : preview;
  const visible = source
    .filter((row) => listingMatchesTransport(row.listing, transport))
    .filter((row) => !verifiedOnly || row.creator.verificationStatus === 'VERIFIED')
    .slice()
    .sort((a, b) => {
      if (sort === 'TIME') {
        return `${a.listing.departureDate}${a.listing.departureTime}`.localeCompare(
          `${b.listing.departureDate}${b.listing.departureTime}`,
        );
      }
      return b.score - a.score;
    });

  const offers = visible.filter((row) => row.kind === 'OFFER');
  const looking = visible.filter((row) => row.kind !== 'OFFER');
  const forcedEmpty = !session && demoState === 'empty';

  const open = (id: string) => router.push({ pathname: '/listing/[id]', params: { id } });

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          tone="brand"
          title={`${shownPlace(query.origin)} → ${shownPlace(query.destination)}`}
          subtitle={`${formatJourneyDate(query.date)} · ${timeWindowLabel(query.timeWindow)}`}
        />
      }
      contentContainerStyle={styles.content}
    >
      <View style={styles.page}>
        <View style={styles.queryCard}>
          <Text variant="route">
            {shownPlace(query.origin)} → {shownPlace(query.destination)}
          </Text>
          {[spelledMatch(query.origin), spelledMatch(query.destination)]
            .filter((line): line is string => line != null)
            .map((line) => (
              <Text key={line} variant="caption" color="secondary">
                {line}
              </Text>
            ))}
        </View>
        {!session ? (
          <Text variant="caption" color="muted">
            {MOCK_NOTICE}
          </Text>
        ) : null}
        <OptionGroup
          label="Transport"
          options={TRANSPORT_OPTIONS}
          value={transport}
          onChange={setTransport}
        />
        <OptionGroup label="Sort" options={SORT_OPTIONS} value={sort} onChange={setSort} />
        <Chip
          label="Verified only"
          selected={verifiedOnly}
          onPress={() => setVerifiedOnly((current) => !current)}
        />

        {session && loading ? <LoadingState label="Searching the board…" /> : null}
        {session && error ? (
          <ErrorState
            title="Search failed"
            message={error}
            onRetry={() => setAttempt((current) => current + 1)}
          />
        ) : null}
        {!session && demoState === 'offline' ? (
          <ErrorState
            title="You're offline"
            message="The preview needs a connection on this device."
            onRetry={() => setDemoState('ready')}
          />
        ) : null}
        {!session && demoState === 'loading' ? <LoadingState label="Searching…" /> : null}

        {forcedEmpty || (!loading && !error && visible.length === 0 && demoState === 'ready') ? (
          <EmptyState
            title="No rides on that search"
            message="Widen the time, or post that you need a seat."
            actionLabel="Post a request"
            onAction={() => router.push('/looking-for-ride')}
          />
        ) : null}

        {!loading &&
        !error &&
        !forcedEmpty &&
        demoState !== 'offline' &&
        demoState !== 'loading' ? (
          <>
            <Text variant="label">Seats on offer · {offers.length}</Text>
            {offers.map((row) => (
              <RideRow
                key={row.listing.id}
                listing={row.listing}
                name={row.creator.fullName}
                score={row.score}
                detail={row.reasons[0]}
                onPress={() => open(row.listing.id)}
              />
            ))}
            <Text variant="label" style={styles.group}>
              Also looking · {looking.length}
            </Text>
            {looking.map((row) => (
              <RideRow
                key={row.listing.id}
                listing={row.listing}
                name={row.creator.fullName}
                score={row.score}
                detail={row.reasons[0]}
                onPress={() => open(row.listing.id)}
              />
            ))}
            <View style={styles.cab}>
              <Text variant="label">Possible shared cab</Text>
              <Text variant="bodySm" color="secondary">
                No seat is booked until someone agrees.
              </Text>
              <Button
                label="Post that you need a seat"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() =>
                  router.push({
                    pathname: '/looking-for-ride',
                    params: { origin: query.origin, destination: query.destination },
                  })
                }
              />
            </View>
            {session && hasMore ? (
              <Button
                label="More results"
                variant="secondary"
                loading={loadingMore}
                onPress={() => {
                  setLoadingMore(true);
                  searchRides(query, { limit: 20, offset: rows.length })
                    .then((found) => {
                      setRows((current) => [...current, ...found]);
                      setHasMore(found.length === 20);
                    })
                    .catch((caught) => {
                      setError(caught instanceof Error ? caught.message : 'Search failed');
                    })
                    .finally(() => setLoadingMore(false));
                }}
              />
            ) : null}
          </>
        ) : null}

        {!session && __DEV__ ? <DemoStateSwitch value={demoState} onChange={setDemoState} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing[10],
  },
  page: {
    gap: spacing[3],
    marginTop: spacing[3],
  },
  group: {
    marginTop: spacing[4],
  },
  queryCard: {
    gap: spacing[1],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  cab: {
    gap: spacing[2],
    marginTop: spacing[4],
    padding: spacing[4],
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
  },
});
