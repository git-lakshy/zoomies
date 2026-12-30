import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { RideCard } from '@/components/ride/ride-card';
import { useInterest } from '@/components/ride/use-interest';
import { Loader } from '@/components/scene/loader';
import {
  Chip,
  ChipRow,
  Empty,
  ErrorNote,
  Icon,
  Segmented,
  Sheet,
  TabHeader,
  Tap,
  Text,
  type IconName,
} from '@/components/ui';
import { QUICK_PLACES } from '@/constants/places';
import { colors, layout, radius, space } from '@/constants/theme';
import { dayLabel } from '@/lib/format';
import { loadBoard } from '@/lib/pages';
import { messageOf, useLoad } from '@/lib/use-load';
import type { FeedSort, FeedType, ListingRecord } from '@/types/domain';

const PAGE = 20;

const types = [
  { value: 'ALL', label: 'Everyone' },
  { value: 'OFFER', label: 'Has seats' },
  { value: 'LOOKING', label: 'Needs a seat' },
] as const;

const sorts: { value: FeedSort; label: string; detail: string; icon: IconName }[] = [
  {
    value: 'LEAVING',
    label: 'Leaving soon',
    detail: 'The next ride out is at the top',
    icon: 'time-outline',
  },
  { value: 'HOT', label: 'Popular', detail: 'Most interest and questions', icon: 'flame-outline' },
  { value: 'NEW', label: 'Just posted', detail: 'Newest posts first', icon: 'sparkles-outline' },
];

export default function BoardScreen() {
  const router = useRouter();
  const { isPreview } = useAuth();
  const [type, setType] = useState<FeedType>('ALL');
  const [sort, setSort] = useState<FeedSort>('LEAVING');
  const [place, setPlace] = useState('');
  const [sorting, setSorting] = useState(false);
  const [more, setMore] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });

  const board = useLoad(`${type} ${sort} ${place}`, async () => {
    const page = await loadBoard(sort, type, place, { limit: PAGE, offset: 0 });
    return { rows: page.rows, offset: page.received, done: page.received < PAGE };
  });
  const { data } = board;
  const mark = useInterest((change) =>
    board.setData((old) => ({ ...old, rows: old.rows.map(change) })),
  );

  const loadMore = async () => {
    if (!data || data.done || more.busy) return;
    setMore({ busy: true, error: null });
    try {
      const page = await loadBoard(sort, type, place, { limit: PAGE, offset: data.offset });
      board.setData((old) => {
        const seen = new Set(old.rows.map((row) => row.listing.id));
        return {
          rows: [...old.rows, ...page.rows.filter((row) => !seen.has(row.listing.id))],
          offset: old.offset + page.received,
          done: page.received < PAGE,
        };
      });
      setMore({ busy: false, error: null });
    } catch (caught) {
      setMore({ busy: false, error: messageOf(caught) });
    }
  };

  const rows = data?.rows ?? [];
  const startsDay = (row: ListingRecord, index: number) =>
    sort === 'LEAVING' && row.listing.departureDate !== rows[index - 1]?.listing.departureDate;

  return (
    <Screen
      scroll={false}
      header={
        <TabHeader
          title="Board"
          sample={isPreview}
          right={
            <Tap
              accessibilityLabel={`Sort, ${sorts.find((one) => one.value === sort)?.label}`}
              onPress={() => setSorting(true)}
              style={styles.sort}
            >
              <Icon name="swap-vertical" size={18} />
              <Text variant="label">{sorts.find((one) => one.value === sort)?.label}</Text>
            </Tap>
          }
        />
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(row) => row.listing.id}
        renderItem={({ item, index }) => (
          <View style={styles.item}>
            {startsDay(item, index) ? (
              <Text variant="label" color="soft" accessibilityRole="header" style={styles.day}>
                {dayLabel(item.listing.departureDate)}
              </Text>
            ) : null}
            <RideCard record={item} index={index} onInterest={() => mark(item)} />
          </View>
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        windowSize={7}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl
            refreshing={board.refreshing}
            onRefresh={board.refresh}
            colors={[colors.ink]}
            tintColor={colors.ink}
          />
        }
        ListHeaderComponent={
          <View style={styles.filters}>
            <Segmented options={types} value={type} onChange={setType} onPage />
            <ChipRow>
              {QUICK_PLACES.map((one) => (
                <Chip
                  key={one.name}
                  label={one.short}
                  icon={one.icon}
                  selected={place === one.name}
                  onPress={() => setPlace(place === one.name ? '' : one.name)}
                />
              ))}
            </ChipRow>
            {board.error ? <ErrorNote message={board.error} onRetry={board.retry} /> : null}
          </View>
        }
        ListEmptyComponent={
          board.loading ? (
            <Loader vehicle="auto" label="Checking the board" />
          ) : board.error ? undefined : (
            <Empty
              vehicle={type === 'LOOKING' ? 'waver' : 'auto'}
              title={place ? 'Nobody is headed there yet' : 'The board is empty'}
              message={
                place
                  ? 'Post it yourself and the next person going that way will find you.'
                  : 'Post the first ride and everyone at your college can see it.'
              }
              action={type === 'LOOKING' ? 'I need a seat' : 'Post a ride'}
              onAction={() =>
                router.push({
                  pathname: type === 'LOOKING' ? '/looking-for-ride' : '/offer-ride',
                  params: place ? { destination: place } : {},
                })
              }
            />
          )
        }
        ListFooterComponent={
          more.busy ? (
            <ActivityIndicator color={colors.ink} style={styles.more} />
          ) : more.error ? (
            <ErrorNote message={more.error} onRetry={loadMore} />
          ) : undefined
        }
      />
      <Sheet visible={sorting} title="Sort the board" onClose={() => setSorting(false)}>
        {sorts.map((one) => {
          const on = one.value === sort;
          return (
            <Tap
              key={one.value}
              accessibilityRole="radio"
              accessibilityLabel={`${one.label}. ${one.detail}`}
              accessibilityState={{ checked: on }}
              onPress={() => {
                setSort(one.value);
                setSorting(false);
              }}
              style={[styles.option, on ? styles.optionOn : null]}
            >
              <Icon name={one.icon} />
              <View style={styles.grow}>
                <Text variant="strong">{one.label}</Text>
                <Text variant="tiny" color="soft">
                  {one.detail}
                </Text>
              </View>
              {on ? <Icon name="checkmark" /> : null}
            </Tap>
          );
        })}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: layout.gutter, paddingBottom: space.xxl, gap: space.md },
  filters: { gap: space.md },
  item: { gap: space.sm },
  day: { paddingTop: space.sm, paddingLeft: 4 },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: space.md,
  },
  more: { paddingVertical: space.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 62,
    paddingHorizontal: space.lg,
    borderRadius: radius.md + 2,
    backgroundColor: colors.well,
  },
  optionOn: { backgroundColor: colors.taxiSoft },
  grow: { flex: 1 },
});
