import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DemoStateSwitch, type DemoState } from '@/components/dev/demo-state-switch';
import { ResultGroup } from '@/components/find-ride/result-group';
import { TRANSPORT_OPTIONS } from '@/components/find-ride/transport-options';
import { Screen } from '@/components/layout/screen';
import { ListingCard } from '@/components/listing/listing-card';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  OptionGroup,
  ScreenHeader,
  Skeleton,
  Text,
  type OptionGroupOption,
} from '@/components/ui';
import { radius, spacing } from '@/constants/theme';
import { listings, MOCK_NOTICE, studentsById } from '@/data/mock';
import { formatFullDate, formatJourneyDate } from '@/lib/format';
import {
  buildSearchResults,
  listingMatchesTransport,
  sortSearchResults,
  timeWindowLabel,
  transportFilterLabel,
  type ResultSort,
  type RideSearchQuery,
  type RideSearchResult,
  type TransportFilter,
} from '@/lib/search';

const SORT_OPTIONS: OptionGroupOption<ResultSort>[] = [
  { value: 'MATCH', label: 'Best match', icon: 'sparkles-outline' },
  { value: 'TIME', label: 'Soonest', icon: 'time-outline' },
];

export interface ResultsViewProps {
  query: RideSearchQuery;
}

/**
 * Mock search results: three distinct groups, match reasons, filters, and
 * loading / empty / error states. No network call is made.
 */
export function ResultsView({ query }: ResultsViewProps) {
  const router = useRouter();
  const [demoState, setDemoState] = useState<DemoState>('loading');
  const [transportFilter, setTransportFilter] = useState<TransportFilter>(query.transport);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<ResultSort>('MATCH');

  // Simulate a short search so the loading state is observable. If the dev
  // switch has already moved away from loading, leave the user's choice alone.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDemoState((current) => (current === 'loading' ? 'ready' : current));
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  const rawResults = buildSearchResults(query, listings, studentsById);
  const filteredResults = rawResults.filter((result) => {
    if (!listingMatchesTransport(result.listing, transportFilter)) return false;
    if (verifiedOnly) {
      return studentsById[result.listing.creatorId]?.verificationStatus === 'VERIFIED';
    }
    return true;
  });
  const sortedResults = sortSearchResults(filteredResults, sort);

  const offers = sortedResults.filter((result) => result.kind === 'OFFER');
  const lookingStudents = sortedResults.filter(
    (result) => result.kind === 'LOOKING_STUDENT',
  );
  const sharedCabGroups = sortedResults.filter(
    (result) => result.kind === 'LOOKING_GROUP',
  );

  const total = sortedResults.length;
  const forcedEmpty = demoState === 'empty';
  const showEmpty = forcedEmpty || total === 0;

  function openListing(result: RideSearchResult) {
    router.push({ pathname: '/listing/[id]', params: { id: result.listing.id } });
  }

  function editSearch() {
    router.push('/find-ride');
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Search results"
        subtitle={`${formatJourneyDate(query.date)} · ${query.travellers} ${
          query.travellers === 1 ? 'traveller' : 'travellers'
        }`}
        right={
          <IconButton
            name="create-outline"
            accessibilityLabel="Edit search"
            variant="ghost"
            onPress={editSearch}
          />
        }
      />

      <View style={styles.page}>
        <Card>
          <View style={styles.summaryTop}>
            <View style={styles.summaryCopy}>
              <Text variant="overline" color="muted">
                Your search
              </Text>
              <Text variant="bodyStrong" numberOfLines={2} style={styles.summaryRoute}>
                {query.origin} → {query.destination}
              </Text>
              <Text variant="caption" color="secondary" style={styles.summaryMeta}>
                {formatFullDate(query.date)}
                {query.flexDays > 0 ? ' · ±1 day' : ''} ·{' '}
                {timeWindowLabel(query.timeWindow)} · {query.travellers}{' '}
                {query.travellers === 1 ? 'traveller' : 'travellers'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit search"
              onPress={editSearch}
              hitSlop={8}
              style={({ pressed }) => (pressed ? styles.pressed : null)}
            >
              <Text variant="label" color="accent">
                Edit
              </Text>
            </Pressable>
          </View>

          <View style={styles.summaryBadges}>
            <Badge
              label={transportFilterLabel(query.transport)}
              tone="neutral"
              icon="car-outline"
            />
            {query.maxBudget != null ? (
              <Badge label={`Up to ₹${query.maxBudget}`} tone="neutral" icon="cash-outline" />
            ) : null}
            {query.flexDays > 0 ? (
              <Badge label="Flexible dates" tone="neutral" icon="calendar-outline" />
            ) : null}
          </View>
        </Card>

        {demoState === 'loading' ? (
          <View style={styles.section}>
            <Card padded={false}>
              <LoadingState label="Searching rides, students and shared-cab groups…" />
            </Card>
            {[0, 1].map((index) => (
              <Card key={index}>
                <View style={styles.skeletonTop}>
                  <Skeleton width={80} height={22} borderRadius={radius.full} />
                  <Skeleton width={54} height={22} borderRadius={radius.full} />
                </View>
                <Skeleton width="72%" height={16} style={styles.skeletonGap} />
                <Skeleton width="55%" height={14} style={styles.skeletonGapSmall} />
                <Skeleton width="88%" height={14} style={styles.skeletonGapSmall} />
                <Skeleton width="40%" height={14} style={styles.skeletonGapSmall} />
              </Card>
            ))}
          </View>
        ) : null}

        {demoState === 'offline' ? (
          <Card padded={false}>
            <ErrorState
              title="Couldn't load results"
              message="Check your connection and try again. This is a mock search — nothing was lost."
              onRetry={() => setDemoState('ready')}
            />
          </Card>
        ) : null}

        {demoState !== 'loading' && demoState !== 'offline' ? (
          <>
            <Card>
              <View style={styles.filtersHeader}>
                <Text variant="h3">Filters</Text>
                <Text variant="caption" color="muted">
                  {total} of {rawResults.length} matches
                </Text>
              </View>

              <View style={styles.filterStack}>
                <OptionGroup
                  label="Transport"
                  options={TRANSPORT_OPTIONS}
                  value={transportFilter}
                  onChange={setTransportFilter}
                />
                <OptionGroup
                  label="Sort by"
                  options={SORT_OPTIONS}
                  value={sort}
                  onChange={setSort}
                />
                <Chip
                  label="Verified students only"
                  icon="shield-checkmark-outline"
                  selected={verifiedOnly}
                  onPress={() => setVerifiedOnly((current) => !current)}
                />
              </View>
            </Card>

            {showEmpty ? (
              <View style={styles.emptyWrap}>
                <Card padded={false}>
                  <EmptyState
                    icon="compass-outline"
                    title="No matches for this search"
                    message="Try another date, a broader time window, or any transport. You can also post a request so students can find you."
                    actionLabel="Edit search"
                    onAction={editSearch}
                  />
                </Card>
                <Button
                  label="Post a request instead"
                  variant="secondary"
                  onPress={() => router.push('/looking-for-ride')}
                />
              </View>
            ) : (
              <View style={styles.groups}>
                <ResultGroup
                  title="Rides with seats"
                  subtitle="Students offering transport. The host approves every request."
                  icon="car-sport-outline"
                  tone="accent"
                  count={offers.length}
                  emptyMessage="No ride offers have enough seats for this search."
                >
                  {offers.map((result) => (
                    <ListingCard
                      key={result.listing.id}
                      listing={result.listing}
                      creator={studentsById[result.listing.creatorId]}
                      matchScore={result.score}
                      matchReasons={result.reasons}
                      onPress={() => openListing(result)}
                    />
                  ))}
                </ResultGroup>

                <ResultGroup
                  title="Students looking"
                  subtitle="Other students seeking a ride. Not a confirmed ride — coordinate first."
                  icon="people-outline"
                  tone="info"
                  count={lookingStudents.length}
                  emptyMessage="No individual students are looking on this route yet."
                >
                  {lookingStudents.map((result) => (
                    <ListingCard
                      key={result.listing.id}
                      listing={result.listing}
                      creator={studentsById[result.listing.creatorId]}
                      matchScore={result.score}
                      matchReasons={result.reasons}
                      onPress={() => openListing(result)}
                    />
                  ))}
                </ResultGroup>

                <ResultGroup
                  title="Potential shared-cab groups"
                  subtitle="Students open to splitting a cab. A suggestion only — not a confirmed ride."
                  icon="people-circle-outline"
                  tone="info"
                  count={sharedCabGroups.length}
                  emptyMessage="No shared-cab groups match yet."
                  dashed
                >
                  {sharedCabGroups.map((result) => (
                    <ListingCard
                      key={result.listing.id}
                      listing={result.listing}
                      creator={studentsById[result.listing.creatorId]}
                      matchScore={result.score}
                      matchReasons={result.reasons}
                      onPress={() => openListing(result)}
                    />
                  ))}
                </ResultGroup>
              </View>
            )}
          </>
        ) : null}

        {__DEV__ ? <DemoStateSwitch value={demoState} onChange={setDemoState} /> : null}

        <Text variant="caption" color="muted" align="center" style={styles.notice}>
          {MOCK_NOTICE}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[3],
    paddingBottom: spacing[10],
  },
  page: {
    gap: spacing[4],
    paddingTop: spacing[3],
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  summaryCopy: {
    flex: 1,
  },
  summaryRoute: {
    marginTop: spacing[1],
  },
  summaryMeta: {
    marginTop: spacing[1],
  },
  summaryBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  pressed: {
    opacity: 0.7,
  },
  filtersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  filterStack: {
    gap: spacing[4],
  },
  section: {
    gap: spacing[3],
  },
  groups: {
    gap: spacing[6],
  },
  emptyWrap: {
    gap: spacing[3],
  },
  skeletonTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  skeletonGap: {
    marginTop: spacing[4],
  },
  skeletonGapSmall: {
    marginTop: spacing[2],
  },
  notice: {
    paddingHorizontal: spacing[4],
  },
});
