import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { PlaceSuggestions } from '@/components/listing/place-suggestions';
import { RideRow } from '@/components/listing/ride-row';
import {
  Button,
  EmptyState,
  ErrorState,
  ScreenHeader,
  SearchInput,
  SkeletonRows,
  Text,
} from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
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
  const [sortOpen, setSortOpen] = useState(false);
  const [rows, setRows] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(session));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const load = useCallback(
    async (quiet?: boolean) => {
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
    },
    [session, sort, type, query],
  );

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
      header={
        <ScreenHeader title="Leaving campus" subtitle="Board" showBack={false} tone="brand" />
      }
      contentContainerStyle={styles.content}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true).finally(() => setRefreshing(false));
      }}
    >
      <SearchInput value={query} onChangeText={setQuery} placeholder="Airport, Majestic, Mysuru" />
      <PlaceSuggestions query={query} onPick={setQuery} bleed />

      <View style={styles.controls}>
        <View style={styles.segment} accessibilityRole="tablist">
          {TYPES.map((item) => {
            const selected = type === item;
            const label = item === 'ALL' ? 'All' : item === 'OFFER' ? 'Offers' : 'Looking';
            return (
              <Pressable
                key={item}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setType(item)}
                style={[styles.segmentItem, selected ? styles.segmentOn : null]}
              >
                <Text variant="label" color={selected ? 'inverse' : 'secondary'}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${SORTS.find((item) => item.value === sort)?.label}`}
          accessibilityState={{ expanded: sortOpen }}
          onPress={() => setSortOpen((open) => !open)}
          style={styles.sort}
        >
          <Text variant="label" numberOfLines={1}>
            {SORTS.find((item) => item.value === sort)?.label}
          </Text>
          <Ionicons name={sortOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.text} />
        </Pressable>
      </View>
      {sortOpen ? (
        <View style={styles.menu}>
          {SORTS.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: sort === item.value }}
              onPress={() => {
                setSort(item.value);
                setSortOpen(false);
              }}
              style={styles.menuItem}
            >
              <Text variant="label" color={sort === item.value ? 'accent' : 'primary'}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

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
    gap: spacing[3],
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  segmentItem: {
    flex: 1,
    minHeight: spacing[10],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[1],
  },
  segmentOn: {
    backgroundColor: colors.accent,
  },
  sort: {
    minHeight: spacing[10],
    maxWidth: spacing[16] + spacing[12],
    paddingHorizontal: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  menu: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  menuItem: {
    minHeight: spacing[12],
    justifyContent: 'center',
    paddingHorizontal: spacing[3],
  },
  notice: {
    marginBottom: spacing[2],
  },
});
