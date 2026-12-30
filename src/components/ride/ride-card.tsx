import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Avatar, Icon, Tag, Tap, Text, VerifiedName, type TagTone } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { clock, count, dayLabel, firstName, leavesIn, money } from '@/lib/format';
import type { ListingRecord, TravelListing } from '@/types/domain';

import { SeatRow } from './seats';
import { SkyTile, vehicleFor } from './sky-tile';

/** The one thing worth pointing out about a ride, if there is one. */
export function highlight(listing: TravelListing): { label: string; tone: TagTone } | null {
  const soon = leavesIn(listing);
  if (soon?.endsWith('min') && !soon.includes('h'))
    return { label: `Leaves ${soon}`, tone: 'stop' };
  if (listing.listingType === 'OFFER') {
    if (listing.seatsAvailable === 1) return { label: 'Last seat', tone: 'stop' };
    if (!listing.share) return { label: 'Free ride', tone: 'go' };
  }
  if (soon) return { label: `Leaves ${soon}`, tone: 'taxi' };
  return null;
}

const seedOf = (id: string) => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

/** Everything on the card as one sentence, for screen readers. */
function spoken({ listing, creator }: Pick<ListingRecord, 'listing' | 'creator'>): string {
  const when = `${dayLabel(listing.departureDate)} at ${clock(listing.departureTime)}`;
  const route = `${listing.origin} to ${listing.destination}`;
  if (listing.listingType === 'LOOKING') {
    return `${creator.fullName} needs ${count(listing.travellerCount, 'seat')}, ${route}, ${when}. Not a confirmed ride.`;
  }
  const seats = `${count(listing.seatsAvailable, 'seat')} left`;
  return `${creator.fullName} is driving ${route}, ${when}, ${seats}, ${listing.share ? `${money(listing.share)} a seat` : 'free'}.`;
}

export function RideCard({
  record,
  index = 0,
  onInterest,
}: {
  record: ListingRecord;
  index?: number;
  onInterest?: () => void;
}) {
  const router = useRouter();
  const still = useReducedMotion();
  const { listing, creator, interestCount, commentCount, viewerInterested } = record;
  const offer = listing.listingType === 'OFFER';
  const flag = highlight(listing);
  const open = () => router.push({ pathname: '/listing/[id]', params: { id: listing.id } });

  return (
    <Animated.View
      entering={still ? undefined : FadeInDown.duration(220).delay(Math.min(index, 5) * 35)}
      style={styles.card}
    >
      <Tap accessible={false} depth={1} onPress={open} style={styles.side}>
        <SkyTile
          time={listing.departureTime}
          day={dayLabel(listing.departureDate)}
          vehicle={vehicleFor(listing)}
          seed={seedOf(listing.id)}
        />
      </Tap>
      <View style={styles.main}>
        <Tap accessibilityLabel={spoken(record)} depth={0.99} onPress={open} style={styles.facts}>
          {flag ? <Tag label={flag.label} tone={flag.tone} /> : null}
          <View style={styles.top}>
            <View style={styles.place}>
              {offer ? null : (
                <Text variant="small" color="sign">
                  {firstName(creator.fullName)} needs {count(listing.travellerCount, 'seat')} to
                </Text>
              )}
              <Text variant="place" numberOfLines={2}>
                {shortPlace(listing.destination)}
              </Text>
              <Text variant="small" color="soft" numberOfLines={1}>
                from {listing.origin}
              </Text>
            </View>
            {offer && listing.share ? (
              <View style={styles.price}>
                <Text variant="price">{money(listing.share)}</Text>
                <Text variant="tiny" color="muted">
                  a seat
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.seats}>
            {offer ? (
              <SeatRow total={listing.totalSeats} free={listing.seatsAvailable} />
            ) : (
              <SeatRow total={listing.travellerCount} free={0} wanted />
            )}
            <Text variant="tiny" color="soft" numberOfLines={1} style={styles.shrink}>
              {offer
                ? `${listing.seatsAvailable} left`
                : listing.budget
                  ? `Can pay about ${money(listing.budget)}`
                  : 'Not booked yet'}
            </Text>
          </View>
        </Tap>
        <View style={styles.foot}>
          <Tap
            accessibilityLabel={`${creator.fullName}, open profile`}
            onPress={() => router.push({ pathname: '/student/[id]', params: { id: creator.id } })}
            hitSlop={6}
            style={styles.person}
          >
            <Avatar name={creator.fullName} uri={creator.avatarUrl} size={28} />
            <VerifiedName
              name={creator.fullName}
              verified={creator.verificationStatus === 'VERIFIED'}
            />
          </Tap>
          {onInterest ? (
            <Tap
              accessibilityLabel={`Interested, ${interestCount}`}
              accessibilityState={{ selected: viewerInterested }}
              onPress={onInterest}
              depth={0.85}
              hitSlop={8}
              style={[styles.count, viewerInterested ? styles.countOn : null]}
            >
              <Icon
                name={viewerInterested ? 'hand-left' : 'hand-left-outline'}
                size={17}
                color={viewerInterested ? colors.taxiInk : colors.inkSoft}
              />
              <Text variant="tiny" color={viewerInterested ? 'taxi' : 'soft'}>
                {interestCount}
              </Text>
            </Tap>
          ) : null}
          <Tap
            accessibilityLabel={count(commentCount, 'question')}
            onPress={open}
            hitSlop={8}
            style={styles.count}
          >
            <Icon name="chatbubble-outline" size={16} color={colors.inkSoft} />
            <Text variant="tiny" color="soft">
              {commentCount}
            </Text>
          </Tap>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  side: { flexDirection: 'row' },
  main: { flex: 1, minWidth: 0 },
  facts: {
    gap: space.sm,
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: space.md,
    flexGrow: 1,
  },
  top: { flexDirection: 'row', gap: space.sm },
  place: { flex: 1, minWidth: 0, gap: 1 },
  price: { alignItems: 'flex-end' },
  seats: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  shrink: { flexShrink: 1 },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginHorizontal: 14,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  person: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 30,
    paddingHorizontal: 7,
    borderRadius: radius.full,
  },
  countOn: { backgroundColor: colors.taxiSoft },
});
