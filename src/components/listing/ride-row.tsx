import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Enter } from '@/components/motion/enter';
import { Avatar, Button, Text } from '@/components/ui';
import { colors, radius, shadows, spacing } from '@/constants/theme';
import { formatClock, formatJourneyDate, formatMoney } from '@/lib/format';
import type { TravelListing } from '@/types/domain';

export interface RideRowProps {
  listing: TravelListing;
  name?: string;
  course?: string | null;
  year?: number | null;
  avatarUrl?: string | null;
  score?: number;
  interest?: number;
  interested?: boolean;
  comments?: number;
  detail?: string;
  index?: number;
  onPress?: () => void;
  onInterest?: () => void;
}

export function RideRow({
  listing,
  name,
  course,
  year,
  avatarUrl,
  score,
  interest,
  interested,
  comments,
  detail,
  index = 0,
  onPress,
  onInterest,
}: RideRowProps) {
  const offer = listing.listingType === 'OFFER';
  const fare = offer ? listing.expectedContribution : listing.budget;
  const seats = offer
    ? `${listing.seatsAvailable}/${listing.totalSeats} seats`
    : `${listing.travellerCount} going`;
  const who = [course, year != null ? `Yr ${year}` : null].filter(Boolean).join(' · ');
  const money = offer ? formatMoney(fare) : fare != null ? `budget about ${formatMoney(fare)}` : null;
  const rowLabel = [
    `${listing.origin} to ${listing.destination}`,
    formatClock(listing.departureTime),
    formatJourneyDate(listing.departureDate),
    offer ? 'Offer' : 'Looking',
    seats,
    money,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Enter index={index}>
      <View style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rowLabel}
          onPress={onPress}
          style={({ pressed }) => [styles.body, pressed ? styles.pressed : null]}
        >
          <View style={styles.top}>
            <Avatar name={name} uri={avatarUrl} size={40} />
            <View style={styles.identity}>
              <View style={styles.nameRow}>
                <Text variant="label" numberOfLines={1} style={styles.name}>
                  {name ?? (offer ? 'Offer' : 'Looking')}
                </Text>
                {name ? (
                  <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                ) : null}
              </View>
              {who ? (
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {who}
                </Text>
              ) : null}
            </View>
            <View style={styles.when}>
              <Text variant="meta">{formatClock(listing.departureTime)}</Text>
              <Text variant="caption" color="muted">
                {formatJourneyDate(listing.departureDate)}
              </Text>
            </View>
          </View>
          <View style={styles.route}>
            <Text variant="bodyStrong">{listing.origin}</Text>
            <View style={styles.routeTo}>
              <Ionicons name="arrow-forward" size={14} color={colors.textMuted} />
              <Text variant="bodyStrong" style={styles.place}>
                {listing.destination}
              </Text>
            </View>
          </View>
          <View style={styles.stats}>
            <Text variant="caption" color="secondary">
              {seats}
            </Text>
            <Text variant="meta" color={offer ? 'success' : 'muted'}>
              {offer ? formatMoney(fare) : '~'}
            </Text>
            {money && !offer ? (
              <Text variant="caption" color="secondary">
                {money}
              </Text>
            ) : null}
            {interest != null ? (
              <Text variant="caption" color="secondary">
                {interest} interested
              </Text>
            ) : null}
            {comments != null ? (
              <Text variant="caption" color="muted">
                {comments === 1 ? '1 reply' : `${comments} replies`}
              </Text>
            ) : null}
            {detail ? (
              <Text variant="caption" color="secondary">
                {detail}
              </Text>
            ) : null}
            {score != null ? (
              <Text variant="caption" color="secondary">
                {score}%
              </Text>
            ) : null}
            {!offer ? (
              <Text variant="caption" color="secondary">
                Not a confirmed ride
              </Text>
            ) : null}
          </View>
        </Pressable>
        <View style={styles.actions}>
          <Button
            label="View"
            variant="secondary"
            size="sm"
            onPress={onPress}
            style={styles.action}
          />
          <Button
            label={onInterest ? 'Interested' : 'Open'}
            variant="highlight"
            size="sm"
            selected={Boolean(interested)}
            onPress={onInterest ?? onPress}
            style={styles.action}
          />
        </View>
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[2],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing[3],
    ...shadows.card,
  },
  body: {
    gap: spacing[2],
  },
  pressed: {
    opacity: 0.72,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  name: {
    flexShrink: 1,
  },
  when: {
    alignItems: 'flex-end',
  },
  route: {
    gap: spacing[1],
  },
  routeTo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
  },
  place: {
    flex: 1,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[2],
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  action: {
    flex: 1,
  },
});
