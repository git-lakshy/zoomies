import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Avatar, Badge, Card, Text } from '@/components/ui';
import {
  listingStatusMeta,
  listingTypeMeta,
  transportPreferenceMeta,
  transportTypeMeta,
} from '@/constants/listing';
import { colors, radius, spacing } from '@/constants/theme';
import { formatClock, formatJourneyDate, formatMoney } from '@/lib/format';
import type { StudentProfile, TravelListing } from '@/types/domain';

export interface ListingCardProps {
  listing: TravelListing;
  creator?: StudentProfile;
  /** 0–100. Shown only for ranked discovery results. */
  matchScore?: number;
  matchReasons?: string[];
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * One shared card for both listing types. OFFER and LOOKING are distinguished
 * by the type badge, a coloured left edge, and the transport/seat wording.
 * LOOKING cards always say "Not a confirmed ride".
 */
export function ListingCard({
  listing,
  creator,
  matchScore,
  matchReasons,
  onPress,
  style,
}: ListingCardProps) {
  const typeMeta = listingTypeMeta[listing.listingType];
  const statusMeta = listingStatusMeta[listing.status];
  const isOffer = listing.listingType === 'OFFER';
  const edgeColor = isOffer ? colors.offer : colors.looking;

  const transportLabel = isOffer
    ? transportTypeMeta[listing.transportType].label
    : transportPreferenceMeta[listing.transportPreference].label;

  const amount = isOffer ? listing.expectedContribution : listing.budget;
  const amountLabel = isOffer ? 'suggested' : 'budget';
  const capacityLabel = isOffer
    ? listing.seatsAvailable === 0
      ? 'No seats left'
      : `${listing.seatsAvailable} of ${listing.totalSeats} seats left`
    : `${listing.travellerCount} travelling`;

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${typeMeta.label}: ${listing.origin} to ${listing.destination}`}
      style={[styles.card, { borderLeftColor: edgeColor }, style]}
    >
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <Badge label={typeMeta.label} tone={typeMeta.tone} icon={typeMeta.icon} />
          {listing.status !== 'OPEN' ? (
            <Badge label={statusMeta.label} tone={statusMeta.tone} icon={statusMeta.icon} />
          ) : null}
          {!isOffer ? (
            <Badge label="Not a confirmed ride" tone="warning" icon="information-circle-outline" />
          ) : null}
        </View>
        {matchScore != null ? (
          <View style={styles.scorePill}>
            <Ionicons name="sparkles" size={12} color={colors.accent} />
            <Text variant="caption" color="accent" style={styles.scoreText}>
              {matchScore}% match
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.routeBlock}>
        <View style={styles.routeLine}>
          <View style={[styles.dot, { backgroundColor: edgeColor }]} />
          <Text variant="bodyStrong" numberOfLines={2} style={styles.routeText}>
            {listing.origin}
          </Text>
        </View>
        <View style={styles.connector} />
        <View style={styles.routeLine}>
          <View style={[styles.dot, styles.dotHollow, { borderColor: edgeColor }]} />
          <Text variant="bodyStrong" numberOfLines={2} style={styles.routeText}>
            {listing.destination}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
        <Text variant="caption" color="secondary" numberOfLines={1} style={styles.metaText}>
          {formatJourneyDate(listing.departureDate)} · {formatClock(listing.departureTime)} ·{' '}
          {transportLabel}
        </Text>
      </View>

      <View style={styles.capacityRow}>
        <Ionicons name="people-outline" size={14} color={colors.textMuted} />
        <Text variant="caption" color="secondary" numberOfLines={1}>
          {capacityLabel}
        </Text>
      </View>

      <View style={styles.footer}>
        {creator ? (
          <View style={styles.creator}>
            <Avatar name={creator.fullName} size={34} uri={creator.avatarUrl} />
            <View style={styles.creatorCopy}>
              <Text variant="label" numberOfLines={1}>
                {creator.fullName}
              </Text>
              <Text variant="caption" color="muted" numberOfLines={1}>
                {[
                  creator.year ? `${creator.year}${suffix(creator.year)} year` : null,
                  creator.course,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.creator} />
        )}

        <View style={styles.capacity}>
          <Text variant="label" color={isOffer ? 'accent' : 'primary'}>
            {formatMoney(amount)}
          </Text>
          <Text variant="caption" color="muted" numberOfLines={1}>
            {amountLabel}
          </Text>
        </View>
      </View>

      {matchReasons && matchReasons.length > 0 ? (
        <View style={styles.reasons}>
          <Ionicons name="sparkles-outline" size={14} color={colors.accent} />
          <Text variant="caption" color="secondary" style={styles.reasonText}>
            {matchReasons.join(' · ')}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

function suffix(year: number): string {
  if (year % 100 >= 11 && year % 100 <= 13) return 'th';
  if (year % 10 === 1) return 'st';
  if (year % 10 === 2) return 'nd';
  if (year % 10 === 3) return 'rd';
  return 'th';
}

const styles = StyleSheet.create({
  card: {
    borderLeftWidth: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  badges: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[1] + 2,
  },
  scorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    height: 24,
    paddingHorizontal: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  scoreText: {
    fontVariant: ['tabular-nums'],
  },
  routeBlock: {
    marginTop: spacing[4],
  },
  routeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2] + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotHollow: {
    backgroundColor: colors.transparent,
    borderWidth: 2,
  },
  connector: {
    width: 1,
    height: 12,
    marginLeft: 3.5,
    backgroundColor: colors.border,
  },
  routeText: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1] + 2,
    marginTop: spacing[3],
  },
  metaText: {
    flex: 1,
  },
  capacityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1] + 2,
    marginTop: spacing[1] + 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    marginTop: spacing[4],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  creator: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2] + 2,
  },
  creatorCopy: {
    flex: 1,
  },
  capacity: {
    alignItems: 'flex-end',
  },
  reasons: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[1] + 2,
    marginTop: spacing[3],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2] + 2,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
  },
  reasonText: {
    flex: 1,
  },
});
