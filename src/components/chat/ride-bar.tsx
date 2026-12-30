import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Icon, Tap, Text } from '@/components/ui';
import { colors, layout, radius, space } from '@/constants/theme';
import { clock, dayLabel, money } from '@/lib/format';
import type { TravelListing } from '@/types/domain';

/** The agreed facts, pinned above the chat so nobody has to scroll for them. */
export function RideBar({ listing, suggestion }: { listing: TravelListing; suggestion: boolean }) {
  const router = useRouter();
  const offer = listing.listingType === 'OFFER';
  return (
    <View style={styles.bar}>
      <Tap
        accessibilityLabel="Open the ride"
        depth={0.985}
        onPress={() => router.push({ pathname: '/listing/[id]', params: { id: listing.id } })}
        style={styles.facts}
      >
        <Fact label={dayLabel(listing.departureDate)} value={clock(listing.departureTime)} />
        <Fact label="Pickup" value={listing.pickup ?? listing.origin} wide />
        <Fact
          label={offer ? 'Each pays' : 'Budget'}
          value={offer ? money(listing.share) : listing.budget ? money(listing.budget) : 'Open'}
        />
        <Icon name="chevron-forward" size={18} color={colors.inkMuted} />
      </Tap>
      {suggestion ? (
        <View style={styles.loose}>
          <Text variant="small" color="sign" style={styles.grow}>
            Nothing is booked yet. Once you agree, one of you posts the cab.
          </Text>
          <Button
            label="Post it"
            kind="ink"
            size="sm"
            onPress={() =>
              router.push({
                pathname: '/offer-ride',
                params: {
                  origin: listing.origin,
                  destination: listing.destination,
                  date: listing.departureDate,
                  time: listing.departureTime,
                  cab: '1',
                },
              })
            }
          />
        </View>
      ) : null}
    </View>
  );
}

function Fact({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <View style={wide ? styles.grow : null}>
      <Text variant="tiny" color="muted" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="label" numberOfLines={wide ? 2 : 1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginHorizontal: layout.gutter,
    marginBottom: space.sm,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  facts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingHorizontal: space.lg,
    paddingVertical: 11,
  },
  grow: { flex: 1, minWidth: 0 },
  loose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingVertical: space.sm,
    backgroundColor: colors.signSoft,
  },
});
