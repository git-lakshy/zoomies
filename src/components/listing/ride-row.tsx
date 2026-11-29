import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { Enter } from '@/components/motion/enter';
import { bumpSpringTo } from '@/components/motion/spring';
import { Avatar, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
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
  const interestScale = useSharedValue(1);
  const interestStyle = useAnimatedStyle(() => ({ transform: [{ scale: interestScale.value }] }));

  return (
    <Enter index={index}>
    <View style={styles.row}>
      <View style={[styles.rail, { backgroundColor: rail }]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${listing.origin} to ${listing.destination}`}
        onPress={onPress}
        style={({ pressed }) => [styles.body, pressed ? styles.pressed : null]}
      >
        {name ? (
          <View style={styles.top}>
            <Avatar name={name} uri={avatarUrl} size={28} />
            <View style={styles.identity}>
              <Text variant="label" numberOfLines={1}>
                {name}
              </Text>
              {courseLine ? (
                <Text variant="caption" color="muted">
                  {courseLine}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
        <View style={styles.route}>
          <Text variant="routeSm">{listing.origin}</Text>
          <Text variant="routeSm" color="secondary">
            {listing.destination}
          </Text>
        </View>
        <View style={styles.bottom}>
          <Text variant="caption" color="secondary" style={styles.meta}>
            {offer ? 'Offer' : 'Looking'} · {formatJourneyDate(listing.departureDate)} ·{' '}
            {formatClock(listing.departureTime)} · {seats}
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
            hitSlop={spacing[2]}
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
    </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'relative',
    gap: spacing[1],
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rail: {
    position: 'absolute',
    left: 0,
    top: spacing[2],
    bottom: spacing[2],
    width: spacing[1],
    borderRadius: radius.xs,
  },
  body: {
    flex: 1,
    gap: spacing[1],
    paddingLeft: spacing[3],
    borderRadius: radius.sm,
  },
  pressed: {
    backgroundColor: colors.neutralSoft,
  },
  route: {
    gap: 0,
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
    minHeight: spacing[8],
    justifyContent: 'center',
  },
});
