import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Tag, Tap, Text, type TagTone } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { clock, count, dayLabel, firstName, money } from '@/lib/format';
import type { Trip } from '@/lib/pages';

import { SeatRow } from './seats';
import { SkyTile, vehicleFor } from './sky-tile';

function standing({ role, host, listing, past }: Trip): { label: string; tone: TagTone } {
  const name = firstName(host.fullName);
  if (listing.status === 'CANCELLED') return { label: 'Cancelled', tone: 'stop' };
  if (role === 'HOSTING') {
    if (past) return { label: 'You drove', tone: 'plain' };
    if (listing.status === 'CLOSED') return { label: 'Closed to new people', tone: 'plain' };
    return { label: 'You’re driving', tone: 'taxi' };
  }
  if (role === 'RIDING')
    return past
      ? { label: `Rode with ${name}`, tone: 'plain' }
      : { label: 'Seat confirmed', tone: 'go' };
  if (role === 'ASKED')
    return { label: past ? 'Never answered' : `Waiting for ${name}`, tone: 'plain' };
  return { label: past ? 'You were looking' : 'Looking for a seat', tone: 'sign' };
}

/** A ride you are part of, and what your part is. */
export function TripCard({ trip }: { trip: Trip }) {
  const router = useRouter();
  const { listing, role, host, asks, past } = trip;
  const offer = listing.listingType === 'OFFER';
  const state = standing(trip);
  const filled = offer ? listing.totalSeats - listing.seatsAvailable : 0;
  const open = () => router.push({ pathname: '/listing/[id]', params: { id: listing.id } });
  const detail =
    role === 'HOSTING'
      ? filled
        ? `${count(filled, 'rider')} with you`
        : 'Nobody has joined yet'
      : role === 'LOOKING'
        ? `${count(offer ? 0 : listing.travellerCount, 'seat')} needed`
        : `${firstName(host.fullName)} is driving, ${offer ? money(listing.share).toLowerCase() : ''}`;

  return (
    <View style={[styles.card, past ? styles.past : null]}>
      <Tap
        accessibilityLabel={`${state.label}. ${listing.destination}, ${dayLabel(listing.departureDate)} at ${clock(listing.departureTime)}`}
        depth={0.99}
        onPress={open}
        style={styles.row}
      >
        <SkyTile
          time={listing.departureTime}
          day={dayLabel(listing.departureDate)}
          vehicle={vehicleFor(listing)}
        />
        <View style={styles.copy}>
          <Tag label={state.label} tone={state.tone} />
          <Text variant="place" numberOfLines={2}>
            {shortPlace(listing.destination)}
          </Text>
          <Text variant="small" color="soft" numberOfLines={1}>
            from {listing.origin}
          </Text>
          <View style={styles.seats}>
            {offer && !past ? (
              <SeatRow total={listing.totalSeats} free={listing.seatsAvailable} />
            ) : null}
            <Text variant="tiny" color="soft" numberOfLines={1} style={styles.shrink}>
              {detail}
            </Text>
          </View>
        </View>
      </Tap>
      {asks > 0 ? (
        <Tap
          accessibilityLabel={`${count(asks, 'person wants', 'people want')} a seat, answer`}
          onPress={open}
          style={styles.asks}
        >
          <Text variant="label" color="taxi" style={styles.shrink}>
            {count(asks, 'person wants', 'people want')} a seat
          </Text>
          <Text variant="label" color="taxi">
            Answer
          </Text>
        </Tap>
      ) : null}
      {past && role === 'HOSTING' ? (
        <Button
          label="Post this ride again"
          kind="soft"
          size="sm"
          icon="repeat"
          style={styles.again}
          onPress={() =>
            router.push({
              pathname: '/offer-ride',
              params: {
                origin: listing.origin,
                destination: listing.destination,
                time: listing.departureTime,
              },
            })
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.card },
  past: { opacity: 0.92 },
  row: { flexDirection: 'row' },
  copy: { flex: 1, minWidth: 0, gap: 5, padding: 14 },
  seats: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 3 },
  shrink: { flexShrink: 1 },
  asks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: space.lg,
    backgroundColor: colors.taxiSoft,
  },
  again: { margin: space.md, marginTop: space.md },
});
