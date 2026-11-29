import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { formatClock, formatJourneyDate, formatMoney } from '@/lib/format';
import type { TravelListing } from '@/types/domain';

export interface RideRowProps {
  listing: TravelListing;
  name?: string;
  score?: number;
  interest?: number;
  comments?: number;
  detail?: string;
  onPress?: () => void;
}

export function RideRow({
  listing,
  name,
  score,
  interest,
  comments,
  detail,
  onPress,
}: RideRowProps) {
  const offer = listing.listingType === 'OFFER';
  const rail = offer ? colors.offer : colors.looking;
  const fare = offer ? listing.expectedContribution : listing.budget;
  const seats = offer
    ? `${listing.seatsAvailable}/${listing.totalSeats} seats`
    : `${listing.travellerCount} going`;
  const chatter = [
    interest != null && interest > 0 ? `${interest} in` : null,
    comments != null && comments > 0 ? `${comments} replies` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${listing.origin} to ${listing.destination}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { opacity: 0.6 } : null]}
    >
      <View style={[styles.rail, { backgroundColor: rail }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.route}>
            {listing.origin}
            <Text variant="body" color="muted">
              {'  →  '}
            </Text>
            {listing.destination}
          </Text>
          <Text variant="meta">{formatClock(listing.departureTime)}</Text>
        </View>
        <View style={styles.bottom}>
          <Text variant="caption" color="secondary" numberOfLines={1} style={styles.meta}>
            {offer ? 'Offer' : 'Looking'} · {formatJourneyDate(listing.departureDate)} · {seats}
            {name ? ` · ${name}` : ''}
            {detail ? ` · ${detail}` : ''}
          </Text>
          <Text variant="meta" color={offer ? 'success' : 'primary'}>
            {fare == null ? '—' : formatMoney(fare)}
          </Text>
        </View>
        {!offer ? (
          <Text variant="caption" color="muted">
            Not a confirmed ride
          </Text>
        ) : null}
        {score != null || chatter ? (
          <Text variant="caption" color="muted">
            {[score != null ? `${score}% match` : null, chatter || null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rail: {
    width: 3,
    borderRadius: 2,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing[3],
  },
  route: {
    flex: 1,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  meta: {
    flex: 1,
  },
});
