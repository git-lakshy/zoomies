import { Ionicons } from '@expo/vector-icons';
import { PixelRatio, Pressable, StyleSheet, View } from 'react-native';

import { Enter } from '@/components/motion/enter';
import { Avatar, Button, Text } from '@/components/ui';
import { colors, radius, shadows, spacing, typography } from '@/constants/theme';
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
  const money = offer
    ? formatMoney(fare)
    : fare != null
      ? `budget about ${formatMoney(fare)}`
      : null;
  const dayLabel = formatJourneyDate(listing.departureDate);
  const replies = comments == null ? null : comments === 1 ? '1 reply' : `${comments} replies`;
  const interestWord = interested ? 'Interested' : "I'm interested";
  const interestLabel = interest != null ? `${interestWord}, ${interest} interested` : interestWord;
  const dotNudge = Math.max(
    0,
    (PixelRatio.getFontScale() * (typography.bodyStrong.lineHeight ?? 24) - 8) / 2,
  );
  const rowLabel = [
    `${listing.origin} to ${listing.destination}`,
    formatClock(listing.departureTime),
    dayLabel,
    offer ? 'Offer' : 'Looking',
    seats,
    money,
    interest != null ? `${interest} interested` : null,
    replies,
    !offer ? 'Not a confirmed ride' : null,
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
              <Text variant="overline" style={{ color: offer ? colors.accent : colors.yellowInk }}>
                {offer ? 'Offer' : 'Looking'}
              </Text>
              {name ? (
                <View style={styles.nameRow}>
                  <Text variant="label" numberOfLines={1} style={styles.name}>
                    {name}
                  </Text>
                  <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                </View>
              ) : null}
              {who ? (
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {who}
                </Text>
              ) : null}
            </View>
            <View style={styles.when}>
              <Text variant="meta">{formatClock(listing.departureTime)}</Text>
              <Text
                variant="caption"
                style={{ color: dayLabel === 'Today' ? colors.yellowInk : colors.textMuted }}
              >
                {dayLabel}
              </Text>
            </View>
          </View>
          <View style={styles.route}>
            <View style={[styles.connector, { paddingVertical: dotNudge }]}>
              <View style={styles.dot} />
              <View style={styles.stem} />
              <View style={[styles.dot, styles.dotEnd]} />
            </View>
            <View style={styles.places}>
              <Text variant="bodyStrong">{listing.origin}</Text>
              <Text variant="bodyStrong">{listing.destination}</Text>
            </View>
          </View>
          <View style={styles.stats}>
            <Text
              variant="caption"
              style={{ color: offer ? colors.yellowInk : colors.textSecondary }}
            >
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
            {replies ? (
              <Text variant="caption" color="muted">
                {replies}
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
        {onInterest ? (
          <Button
            label={interestWord}
            accessibilityLabel={interestLabel}
            variant="secondary"
            size="sm"
            selected={Boolean(interested)}
            icon={
              interested ? <Ionicons name="checkmark" size={16} color={colors.accent} /> : undefined
            }
            onPress={onInterest}
          />
        ) : null}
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
    flexDirection: 'row',
    gap: spacing[2],
  },
  connector: {
    width: 12,
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  dotEnd: {
    backgroundColor: colors.accent,
  },
  stem: {
    width: 2,
    flex: 1,
    marginVertical: 2,
    backgroundColor: colors.borderStrong,
  },
  places: {
    flex: 1,
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[2],
  },
});
