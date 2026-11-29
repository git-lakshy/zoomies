import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Avatar, Badge, Card, Text } from '@/components/ui';
import { transportPreferenceMeta, transportTypeMeta } from '@/constants/listing';
import { colors, spacing } from '@/constants/theme';
import { formatClock, formatJourneyDate } from '@/lib/format';
import type { JourneyRole } from '@/data/mock';
import type { StudentProfile, TravelListing } from '@/types/domain';

export interface UpcomingJourneyCardProps {
  listing: TravelListing;
  creator?: StudentProfile;
  role: JourneyRole;
  pendingRequests?: number;
  onPress?: () => void;
}

export function UpcomingJourneyCard({
  listing,
  creator,
  role,
  pendingRequests = 0,
  onPress,
}: UpcomingJourneyCardProps) {
  const isOffer = listing.listingType === 'OFFER';
  const transport = isOffer
    ? transportTypeMeta[listing.transportType].label
    : transportPreferenceMeta[listing.transportPreference].label;
  const capacity = isOffer
    ? `${listing.seatsAvailable} of ${listing.totalSeats} seats left`
    : `${listing.travellerCount} travelling`;

  return (
    <Card onPress={onPress} accessibilityLabel={`Upcoming journey to ${listing.destination}`}>
      <View style={styles.topRow}>
        <Badge
          label={role === 'HOSTING' ? "You're hosting" : 'You joined'}
          tone={role === 'HOSTING' ? 'accent' : 'success'}
          icon={role === 'HOSTING' ? 'car-sport-outline' : 'checkmark-circle-outline'}
        />
        <Text variant="caption" color="accent" numberOfLines={1}>
          {formatJourneyDate(listing.departureDate)} · {formatClock(listing.departureTime)}
        </Text>
      </View>

      <Text variant="bodyStrong" numberOfLines={2} style={styles.route}>
        {listing.origin} → {listing.destination}
      </Text>
      <Text variant="caption" color="secondary" style={styles.meta}>
        {transport} · {capacity}
      </Text>

      <View style={styles.footer}>
        <View style={styles.person}>
          {creator ? <Avatar name={creator.fullName} size={28} uri={creator.avatarUrl} /> : null}
          <Text variant="caption" color="secondary" numberOfLines={1} style={styles.personName}>
            {creator?.fullName ?? 'Zoomies student'}
          </Text>
        </View>

        {role === 'HOSTING' && pendingRequests > 0 ? (
          <Badge
            label={`${pendingRequests} pending`}
            tone="warning"
            icon="time-outline"
          />
        ) : null}
        {role === 'JOINED' ? (
          <Badge label="Confirmed" tone="success" icon="shield-checkmark-outline" />
        ) : null}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  route: {
    marginTop: spacing[3],
  },
  meta: {
    marginTop: spacing[1],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  personName: {
    flex: 1,
  },
});
