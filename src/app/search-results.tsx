import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { DayStrip } from '@/components/ride/day-strip';
import { RideCard } from '@/components/ride/ride-card';
import { useInterest } from '@/components/ride/use-interest';
import { Loader } from '@/components/scene/loader';
import {
  Button,
  Chip,
  ChipRow,
  Empty,
  ErrorNote,
  Header,
  IconButton,
  Segmented,
  Sheet,
  Stepper,
  Text,
} from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { count, dayLabel, hasLeft } from '@/lib/format';
import { readRoute, TIME_WINDOWS, type TimeWindow, type TransportFilter } from '@/lib/search';
import { useLoad } from '@/lib/use-load';
import type { ListingRecord } from '@/types/domain';

const transports = [
  { value: 'ANY', label: 'Either' },
  { value: 'PERSONAL_VEHICLE', label: 'Own car' },
  { value: 'SHARED_CAB', label: 'Cab' },
] as const;

const budgets = [null, 100, 200, 300, 500];

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const route = readRoute(params as Record<string, string | string[] | undefined>);
  const { origin, destination } = route;
  const [date, setDate] = useState(route.date);
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('ANY');
  const [travellers, setTravellers] = useState(1);
  const [transport, setTransport] = useState<TransportFilter>('ANY');
  const [maxBudget, setMaxBudget] = useState<number | null>(null);
  const [filtering, setFiltering] = useState(false);

  const query = {
    origin,
    destination,
    date,
    flexDays: 1,
    timeWindow,
    travellers,
    transport,
    maxBudget,
  };
  const results = useLoad(JSON.stringify(query), async () =>
    (await api().searchRides(query, { limit: 50 })).filter((row) => !hasLeft(row.listing)),
  );
  const mark = useInterest((change) => results.setData((rows) => rows.map(change)));

  const rows = results.data ?? [];
  const today = rows.filter((row) => row.listing.departureDate === date);
  const offers = today.filter((row) => row.listing.listingType === 'OFFER');
  const looking = today.filter((row) => row.listing.listingType === 'LOOKING');
  const nearby = rows.filter((row) => row.listing.departureDate !== date);
  const active = Number(travellers > 1) + Number(transport !== 'ANY') + Number(maxBudget !== null);
  const label = dayLabel(date);
  const day = label === 'Today' || label === 'Tomorrow' ? label.toLowerCase() : `on ${label}`;

  const section = (title: string, list: ListingRecord[]) =>
    list.length > 0 ? (
      <View style={styles.section}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {list.map((row, index) => (
          <RideCard key={row.listing.id} record={row} index={index} onInterest={() => mark(row)} />
        ))}
      </View>
    ) : null;

  return (
    <Screen
      header={
        <Header
          title={shortPlace(destination) || 'Anywhere'}
          detail={`from ${origin}`}
          right={
            <IconButton
              name="options-outline"
              label={active ? `Filters, ${active} on` : 'Filters'}
              marked={active > 0}
              onPress={() => setFiltering(true)}
            />
          }
        />
      }
      refreshing={results.refreshing}
      onRefresh={results.refresh}
    >
      <DayStrip value={date} onChange={setDate} />
      <ChipRow>
        {TIME_WINDOWS.map((one) => (
          <Chip
            key={one.value}
            label={one.label}
            selected={timeWindow === one.value}
            onPress={() => setTimeWindow(one.value)}
          />
        ))}
      </ChipRow>

      {results.error ? <ErrorNote message={results.error} onRetry={results.retry} /> : null}
      {results.loading ? (
        <Loader vehicle="cab" label={`Looking for rides to ${shortPlace(destination)}`} />
      ) : null}

      {section(`${count(offers.length, 'ride')} ${day}`, offers)}
      {section('Also looking for a seat', looking)}

      {results.data && offers.length === 0 ? (
        <Empty
          vehicle="auto"
          title={rows.length > 0 ? 'No seats on this day' : 'Nobody has posted this yet'}
          message={
            nearby.length > 0
              ? 'There is something the day before or after. You can also post that you need a seat, and hosts will find you.'
              : 'Post that you need a seat. Anyone driving that way can see it and write to you.'
          }
          action="I need a seat"
          onAction={() =>
            router.push({ pathname: '/looking-for-ride', params: { origin, destination, date } })
          }
          second={active > 0 || timeWindow !== 'ANY' ? 'Clear the filters' : 'I have seats'}
          onSecond={() => {
            if (active > 0 || timeWindow !== 'ANY') {
              setTimeWindow('ANY');
              setTravellers(1);
              setTransport('ANY');
              setMaxBudget(null);
              return;
            }
            router.push({ pathname: '/offer-ride', params: { origin, destination, date } });
          }}
        />
      ) : null}
      {section('The day before or after', nearby)}

      <Sheet
        visible={filtering}
        title="Filters"
        onClose={() => setFiltering(false)}
        footer={<Button label="Show rides" onPress={() => setFiltering(false)} />}
      >
        <View style={styles.filter}>
          <Text variant="strong" style={styles.grow}>
            Seats you need
          </Text>
          <Stepper value={travellers} onChange={setTravellers} max={6} noun="seats" />
        </View>
        <View style={styles.block}>
          <Text variant="strong">How you travel</Text>
          <Segmented options={transports} value={transport} onChange={setTransport} />
        </View>
        <View style={styles.block}>
          <Text variant="strong">Most you would pay</Text>
          <ChipRow inset={space.xl}>
            {budgets.map((amount) => (
              <Chip
                key={String(amount)}
                quiet
                label={amount === null ? 'Any amount' : `₹${amount}`}
                selected={maxBudget === amount}
                onPress={() => setMaxBudget(amount)}
              />
            ))}
          </ChipRow>
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  filter: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, color: colors.ink },
  block: { gap: space.md },
});
