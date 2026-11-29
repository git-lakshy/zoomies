import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { Enter } from '@/components/motion/enter';
import { bumpSpringTo } from '@/components/motion/spring';
import { Text } from '@/components/ui';
import { colors, layout, radius, spacing } from '@/constants/theme';
import { formatClock, formatJourneyDate, formatMoney } from '@/lib/format';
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
  const who = [
    name,
    course,
    year != null ? `Yr ${year}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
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
  const reduced = useReducedMotion();
  const interestScale = useSharedValue(1);
  const interestStyle = useAnimatedStyle(() => ({ transform: [{ scale: interestScale.value }] }));

  return (
    <Enter index={index}>
      <View style={styles.row}>
        <View style={[styles.rail, { backgroundColor: rail }]} />
        <View style={styles.body}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rowLabel}
            onPress={onPress}
            style={({ pressed }) => [pressed ? styles.pressed : null]}
          >
            <View style={styles.routeRow}>
              <View style={styles.route}>
                <Text variant="routeSm" numberOfLines={1}>
                  {listing.origin}
                </Text>
                <Text variant="routeSm" color="secondary" numberOfLines={1}>
                  {listing.destination}
                </Text>
              </View>
              <View style={styles.when}>
                <Text variant="meta">{formatClock(listing.departureTime)}</Text>
                <Text variant="caption" color="muted">
                  {formatJourneyDate(listing.departureDate)}
                </Text>
              </View>
            </View>
            <View style={styles.metaRow}>
              <Text variant="overline" color={offer ? 'success' : 'secondary'}>
                {offer ? 'Offer' : 'Looking'}
              </Text>
              <Text variant="caption" color="secondary">
                {seats}
                {detail ? ` · ${detail}` : ''}
                {score != null ? ` · ${score}%` : ''}
                {!offer ? ' · Not a confirmed ride' : ''}
              </Text>
              <Text variant="meta" color={offer ? 'success' : 'muted'} style={styles.fare}>
                {offer ? formatMoney(fare) : '~'}
              </Text>
            </View>
          </Pressable>
          {who || onInterest || comments != null ? (
            <View style={styles.footer}>
              <Text variant="caption" color="muted" numberOfLines={1} style={styles.who}>
                {who}
              </Text>
              {onInterest ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${interest ?? 0} interested`}
                  accessibilityState={{ selected: Boolean(interested) }}
                  hitSlop={spacing[1]}
                  onPress={() => {
                    bump();
                    if (!reduced) bumpSpringTo(interestScale);
                    onInterest();
                  }}
                >
                  <Animated.View style={[styles.count, interestStyle]}>
                    <Ionicons
                      name={interested ? 'caret-up' : 'caret-up-outline'}
                      size={16}
                      color={interested ? colors.accent : colors.textMuted}
                    />
                    <Text variant="caption" color={interested ? 'accent' : 'muted'}>
                      {interest ?? 0}
                    </Text>
                  </Animated.View>
                </Pressable>
              ) : null}
              {comments != null ? (
                <View style={styles.count}>
                  <Ionicons name="chatbubble-outline" size={16} color={colors.textMuted} />
                  <Text variant="caption" color="muted">
                    {comments}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </Enter>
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
  pressed: {
    backgroundColor: colors.neutralSoft,
  },
  rail: {
    width: 3,
    borderRadius: radius.xs,
  },
  body: {
    flex: 1,
    gap: spacing[1],
  },
  routeRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  route: {
    flex: 1,
  },
  when: {
    alignItems: 'flex-end',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  fare: {
    marginLeft: 'auto',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  who: {
    flex: 1,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    minHeight: layout.minTouchTarget,
  },
});
