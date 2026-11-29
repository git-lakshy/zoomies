import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { Enter } from '@/components/motion/enter';
import { bumpSpringTo, moveSpring } from '@/components/motion/spring';
import { Avatar, Text } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { countLabel, formatClock, formatJourneyDate, formatMoney } from '@/lib/format';
import { bump } from '@/lib/haptics';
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
  const rail = offer ? colors.offer : colors.looking;
  const fare = offer ? listing.expectedContribution : listing.budget;
  const seats = offer
    ? `${listing.seatsAvailable}/${listing.totalSeats} seats`
    : `${listing.travellerCount} going`;
  const courseLine = [course, year != null ? `Year ${year}` : null].filter(Boolean).join(' · ');
  const reduced = useReducedMotion();
  const rowScale = useSharedValue(1);
  const interestScale = useSharedValue(1);
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ scale: rowScale.value }] }));
  const interestStyle = useAnimatedStyle(() => ({ transform: [{ scale: interestScale.value }] }));

  return (
    <Enter index={index}>
    <Animated.View style={[styles.row, rowStyle]}>
      <View style={[styles.rail, { backgroundColor: rail }]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${listing.origin} to ${listing.destination}`}
        onPress={onPress}
        onPressIn={() => {
          if (!reduced) moveSpring(rowScale, 0.98);
        }}
        onPressOut={() => {
          moveSpring(rowScale, 1);
        }}
        style={styles.body}
      >
        {name ? (
          <View style={styles.top}>
            <Avatar name={name} uri={avatarUrl} size={36} />
            <View style={styles.identity}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {name}
              </Text>
              {courseLine ? (
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {courseLine}
                </Text>
              ) : null}
            </View>
            <Text variant="meta">{formatClock(listing.departureTime)}</Text>
          </View>
        ) : null}
        <Text variant="route">{listing.origin}</Text>
        <Text variant="route" color="secondary">
          {listing.destination}
        </Text>
        <View style={styles.bottom}>
          <Text variant="caption" color="secondary" style={styles.meta}>
            {offer ? 'Offer' : 'Looking'} · {formatJourneyDate(listing.departureDate)}
            {name ? '' : ` · ${formatClock(listing.departureTime)}`} · {seats}
            {detail ? ` · ${detail}` : ''}
            {score != null ? ` · ${score}% match` : ''}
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
      </Pressable>
      {onInterest ? (
        <View style={styles.chatter}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={countLabel(interest ?? 0, 'interested', 'interested')}
            onPress={() => {
              bump();
              if (!reduced) bumpSpringTo(interestScale);
              onInterest?.();
            }}
            style={styles.interest}
          >
            <Animated.View style={interestStyle}>
            <Text variant="label" color={interested ? 'accent' : 'secondary'}>
              {interested ? '▲' : '△'} {countLabel(interest ?? 0, 'interested', 'interested')}
            </Text>
            </Animated.View>
          </Pressable>
          <Text variant="caption" color="muted">
            {countLabel(comments ?? 0, 'reply', 'replies')}
          </Text>
        </View>
      ) : comments != null && comments > 0 ? (
        <Text variant="caption" color="muted">
          {countLabel(comments, 'reply', 'replies')}
        </Text>
      ) : null}
    </Animated.View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'relative',
    gap: spacing[2],
    paddingVertical: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rail: {
    position: 'absolute',
    left: 0,
    top: spacing[3],
    bottom: spacing[3],
    width: 3,
    borderRadius: 2,
  },
  body: {
    flex: 1,
    gap: 2,
    paddingLeft: spacing[3],
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  identity: {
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
  chatter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingLeft: spacing[3],
  },
  interest: {
    minHeight: 36,
    justifyContent: 'center',
  },
});
