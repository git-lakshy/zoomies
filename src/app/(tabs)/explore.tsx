import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { PlaceSuggestions } from '@/components/listing/place-suggestions';
import { RideRow } from '@/components/listing/ride-row';
import { Button, EmptyState, ErrorState, SearchInput, SkeletonRows, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { getCreator, listings, MOCK_NOTICE } from '@/data/mock';
import { browseRides, toggleInterest } from '@/lib/rides';
import type { FeedSort } from '@/types/domain';
import type { ListingRecord } from '@/lib/map';

const SORTS: { value: FeedSort; label: string }[] = [
  { value: 'HOT', label: 'Hot' },
  { value: 'NEW', label: 'New' },
  { value: 'LEAVING', label: 'Leaving soon' },
];

const TYPES = ['ALL', 'OFFER', 'LOOKING'] as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [sort, setSort] = useState<FeedSort>('HOT');
  const [type, setType] = useState<(typeof TYPES)[number]>('ALL');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(session));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const load = useCallback(async (quiet?: boolean) => {
    if (!session) return;
    if (quiet !== true) setLoading(true);
    setError(null);
    try {
      const page = await browseRides(sort, type, query.trim(), { limit: pageSize, offset: 0 });
      setRows(page);
      setHasMore(page.length === pageSize);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the board');
    } finally {
      setLoading(false);
    }
  }, [session, sort, type, query]);

  const loadMore = async () => {
    if (!session || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await browseRides(sort, type, query.trim(), {
        limit: pageSize,
        offset: rows.length,
      });
      setRows((current) => [...current, ...page]);
      setHasMore(page.length === pageSize);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the board');
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const open = (id: string) => router.push({ pathname: '/listing/[id]', params: { id } });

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
      <Text variant="overline" color="muted">
        Board
      </Text>
      <Text variant="h2">Leaving campus</Text>
      <SearchInput value={query} onChangeText={setQuery} placeholder="Airport, Majestic, Mysuru" />
      <View style={styles.spots}>
        <PlaceSuggestions query={query} onPick={setQuery} />
      </View>

      <View style={styles.filters}>
        {SORTS.map((item) => (
          <Pressable key={item.value} onPress={() => setSort(item.value)} style={styles.filter}>
            <Text variant="label" color={sort === item.value ? 'accent' : 'muted'}>
              {item.label}
            </Text>
          </Pressable>
        ))}
        {TYPES.map((item) => (
          <Pressable key={item} onPress={() => setType(item)} style={styles.filter}>
            <Text variant="label" color={type === item ? 'primary' : 'muted'}>
              {item === 'ALL' ? 'All' : item === 'OFFER' ? 'Offers' : 'Looking'}
            </Text>
          </Pressable>
        ))}
      </View>

      {!session ? (
        <View>
          <Text variant="caption" color="muted" style={styles.notice}>
            {MOCK_NOTICE}
          </Text>
          {listings
            .filter((listing) => type === 'ALL' || listing.listingType === type)
            .slice(0, 8)
            .map((listing) => (
              <RideRow
                key={listing.id}
                listing={listing}
                name={getCreator(listing)?.fullName}
                onPress={() => open(listing.id)}
              />
            ))}
        </View>
      ) : null}

      {session && loading ? <SkeletonRows /> : null}
      {session && error ? (
        <ErrorState title="Board unavailable" message={error} onRetry={load} />
      ) : null}
      {session && !loading && !error && rows.length === 0 ? (
        <EmptyState
          title="Nothing on this filter"
          message="Try another place, or post the ride yourself."
          actionLabel="Offer a ride"
          onAction={() => router.push('/offer-ride')}
        />
      ) : null}
      {session && !loading && !error
        ? rows.map((row, index) => (
            <RideRow
              key={row.listing.id}
              index={index}
              listing={row.listing}
              name={row.creator.fullName}
              course={row.creator.course}
              year={row.creator.year}
              avatarUrl={row.creator.avatarUrl}
              interest={row.interestCount}
              interested={row.viewerInterested}
              comments={row.commentCount}
              onPress={() => open(row.listing.id)}
              onInterest={() => {
                const next = !row.viewerInterested;
                setRows((current) =>
                  current.map((item) =>
                    item.listing.id === row.listing.id
                      ? {
                          ...item,
                          viewerInterested: next,
                          interestCount: Math.max(0, item.interestCount + (next ? 1 : -1)),
                        }
                      : item,
                  ),
                );
                if (!session) return;
                toggleInterest(row.listing.id, next, session.user.id).catch(() => {
                  void load();
                });
              }}
            />
          ))
        : null}
      {session && !loading && !error && hasMore ? (
        <Button
          label={loadingMore ? 'Loading…' : 'More posts'}
          variant="secondary"
          loading={loadingMore}
          onPress={loadMore}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[4],
    paddingBottom: spacing[10],
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginTop: spacing[3],
    marginBottom: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
  },
  notice: {
    marginBottom: spacing[2],
  },
  spots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[3],
  },
});
