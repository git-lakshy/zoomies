import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  InfoRow,
  ScreenHeader,
  Text,
  VerificationBadge,
} from '@/components/ui';
import { APP } from '@/constants/config';
import {
  listingStatusMeta,
  listingTypeMeta,
  transportPreferenceMeta,
  transportTypeMeta,
} from '@/constants/listing';
import { colors, radius, spacing } from '@/constants/theme';
import { MOCK_NOTICE } from '@/data/mock';
import { firstName, formatClock, formatFullDate, formatJourneyDate, formatMoney } from '@/lib/format';
import type { StudentProfile, TravelListing } from '@/types/domain';
import type { IconName } from '@/types/ui';

export interface ListingDetailViewProps {
  listing?: TravelListing;
  creator?: StudentProfile;
  isCurrentUser: boolean;
}

interface CtaConfig {
  label: string;
  disabled: boolean;
  variant: 'primary' | 'secondary';
  icon: IconName;
  caption?: string;
  preview?: string;
}

function suffix(year: number): string {
  if (year % 100 >= 11 && year % 100 <= 13) return 'th';
  if (year % 10 === 1) return 'st';
  if (year % 10 === 2) return 'nd';
  if (year % 10 === 3) return 'rd';
  return 'th';
}

function studyLine(student?: StudentProfile): string {
  if (!student) return `${APP.launchCollege.shortName} student`;
  const year = student.year ? `${student.year}${suffix(student.year)} year` : null;
  return [year, student.course].filter(Boolean).join(' · ') || `${APP.launchCollege.shortName} student`;
}

/**
 * Full listing detail. OFFER and LOOKING are separated by colour, wording and
 * a persistent "Not a confirmed ride" badge on every LOOKING listing.
 *
 * Join requests and messaging belong to later batches, so the primary action
 * shows a clearly labelled preview instead of pretending to send anything.
 */
export function ListingDetailView({
  listing,
  creator,
  isCurrentUser,
}: ListingDetailViewProps) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);

  if (!listing) {
    return (
      <Screen scroll>
        <ScreenHeader title="Ride details" />
        <EmptyState
          icon="document-text-outline"
          title="Ride not found"
          message="This listing may have been removed from the demo data."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const isOffer = listing.listingType === 'OFFER';
  const typeMeta = listingTypeMeta[listing.listingType];
  const statusMeta = listingStatusMeta[listing.status];
  const edgeColor = isOffer ? colors.accent : colors.info;
  const creatorName = creator?.fullName ?? 'this student';

  const transportLabel = isOffer
    ? transportTypeMeta[listing.transportType].label
    : transportPreferenceMeta[listing.transportPreference].label;

  const amountValue = isOffer
    ? formatMoney(listing.expectedContribution)
    : listing.budget != null
      ? formatMoney(listing.budget)
      : 'Not specified';

  const seatsValue = isOffer
    ? listing.seatsAvailable === 0
      ? 'No seats left'
      : `${listing.seatsAvailable} of ${listing.totalSeats} seats available`
    : `${listing.travellerCount} ${listing.travellerCount === 1 ? 'traveller' : 'travellers'}`;

  const flexibilityValue =
    listing.flexibilityMinutes > 0
      ? `±${listing.flexibilityMinutes} min`
      : 'Fixed time';

  function ctaConfig(listing: TravelListing): CtaConfig {
    if (isCurrentUser) {
      return {
        label: isOffer ? 'Manage this ride' : 'Manage your request',
        disabled: false,
        variant: 'secondary',
        icon: 'settings-outline',
        preview: `Host tools and My Rides arrive in Batch D. Nothing has changed.`,
      };
    }

    if (listing.listingType === 'OFFER') {
      if (listing.status === 'OPEN' && listing.seatsAvailable > 0) {
        return {
          label: 'Request to join',
          disabled: false,
          variant: 'primary',
          icon: 'person-add-outline',
          preview: `Preview only — join requests arrive in Batch D. No request has been sent to ${firstName(
            creatorName,
          )}.`,
        };
      }
      if (listing.status === 'FULL' || listing.seatsAvailable === 0) {
        return {
          label: 'Ride is full',
          disabled: true,
          variant: 'secondary',
          icon: 'lock-closed-outline',
          caption: 'No seats are available on this ride.',
        };
      }
      if (listing.status === 'CANCELLED') {
        return {
          label: 'Ride cancelled',
          disabled: true,
          variant: 'secondary',
          icon: 'close-circle-outline',
          caption: 'The host cancelled this ride.',
        };
      }
      if (listing.status === 'COMPLETED') {
        return {
          label: 'Ride completed',
          disabled: true,
          variant: 'secondary',
          icon: 'checkmark-done-outline',
          caption: 'This ride has already happened.',
        };
      }
      return {
        label: 'Ride closed',
        disabled: true,
        variant: 'secondary',
        icon: 'lock-closed-outline',
        caption: 'The host is not accepting requests.',
      };
    }

    if (listing.status === 'OPEN') {
      return {
        label: `Coordinate with ${firstName(creatorName)}`,
        disabled: false,
        variant: 'secondary',
        icon: 'chatbubbles-outline',
        preview:
          'Messaging arrives in Batch E. This is a suggestion, not a confirmed ride. Nothing has been sent.',
      };
    }

    return {
      label: 'Request unavailable',
      disabled: true,
      variant: 'secondary',
      icon: 'close-circle-outline',
      caption: 'This request is no longer open.',
    };
  }

  const cta = ctaConfig(listing);
  const iconColor = cta.variant === 'primary' ? colors.textInverse : colors.text;

  const footer = (
    <View style={styles.footer}>
      {!isOffer ? (
        <Text variant="caption" color="muted" align="center">
          Suggestion only · Not a confirmed ride.
        </Text>
      ) : null}

      {preview ? (
        <View style={styles.preview}>
          <Ionicons name="information-circle" size={18} color={colors.info} />
          <Text variant="caption" color="secondary" style={styles.previewText}>
            {preview}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss preview note"
            onPress={() => setPreview(null)}
            hitSlop={8}
          >
            <Ionicons name="close" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}

      <Button
        label={cta.label}
        variant={cta.variant}
        disabled={cta.disabled}
        onPress={() => setPreview(cta.preview ?? null)}
        icon={<Ionicons name={cta.icon} size={18} color={iconColor} />}
      />
      {cta.caption ? (
        <Text variant="caption" color="muted" align="center">
          {cta.caption}
        </Text>
      ) : null}
    </View>
  );

  return (
    <Screen scroll contentContainerStyle={styles.content} footer={footer}>
      <ScreenHeader title="Ride details" subtitle={typeMeta.label} />

      <View style={styles.page}>
        <View
          style={[
            styles.banner,
            {
              backgroundColor: isOffer ? colors.accentSoft : colors.infoSoft,
              borderColor: edgeColor,
            },
          ]}
        >
          <View style={styles.bannerTop}>
            <View style={[styles.bannerIcon, { backgroundColor: edgeColor }]}>
              <Ionicons name={typeMeta.icon} size={22} color={colors.white} />
            </View>
            <View style={styles.bannerCopy}>
              <Text variant="overline" style={{ color: edgeColor }}>
                {typeMeta.label}
              </Text>
              <Text variant="h2">
                {isOffer ? 'Seats are available' : 'Looking for a ride'}
              </Text>
            </View>
          </View>
          <Text variant="bodySm" color="secondary" style={styles.bannerText}>
            {isOffer
              ? 'Transport is available. The host decides who joins.'
              : 'This student does not have confirmed transport yet. Coordinate together — it is not a booking.'}
          </Text>
          <View style={styles.bannerBadges}>
            <Badge label={statusMeta.label} tone={statusMeta.tone} icon={statusMeta.icon} />
            {!isOffer ? (
              <Badge
                label="Not a confirmed ride"
                tone="warning"
                icon="information-circle-outline"
              />
            ) : null}
          </View>
        </View>

        <Card>
          <View style={styles.routeRow}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: edgeColor }]} />
              <View style={styles.connector} />
              <View style={[styles.dot, styles.dotHollow, { borderColor: edgeColor }]} />
            </View>
            <View style={styles.routeCopy}>
              <View>
                <Text variant="overline" color="muted">
                  Pickup
                </Text>
                <Text variant="bodyStrong">{listing.origin}</Text>
                {listing.originDetail ? (
                  <Text variant="caption" color="secondary">
                    {listing.originDetail}
                  </Text>
                ) : null}
              </View>
              <View style={styles.routeStop}>
                <Text variant="overline" color="muted">
                  Drop-off
                </Text>
                <Text variant="bodyStrong">{listing.destination}</Text>
                {listing.destinationDetail ? (
                  <Text variant="caption" color="secondary">
                    {listing.destinationDetail}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
          {listing.distanceKm != null ? (
            <Text variant="caption" color="muted" style={styles.distance}>
              Approx. {listing.distanceKm} km
            </Text>
          ) : null}
        </Card>

        <Card padded={false}>
          <View style={styles.detailList}>
            <InfoRow
              icon="calendar-outline"
              label="Date"
              value={`${formatJourneyDate(listing.departureDate)} · ${formatFullDate(
                listing.departureDate,
              )}`}
            />
            <Divider />
            <InfoRow
              icon="time-outline"
              label="Departure"
              value={`${formatClock(listing.departureTime)} · ${flexibilityValue}`}
            />
            <Divider />
            <InfoRow
              icon="people-outline"
              label={isOffer ? 'Seats' : 'Travellers'}
              value={seatsValue}
              tone={isOffer && listing.seatsAvailable > 0 ? 'success' : 'neutral'}
              emphasize={isOffer}
            />
            <Divider />
            <InfoRow icon="car-outline" label="Transport" value={transportLabel} />
            <Divider />
            <InfoRow
              icon="cash-outline"
              label={isOffer ? 'Suggested contribution' : 'Budget'}
              value={amountValue}
              tone={isOffer ? 'accent' : 'info'}
              emphasize
            />
          </View>
        </Card>

        <Card>
          <View style={styles.creatorRow}>
            <Avatar name={creator?.fullName} uri={creator?.avatarUrl} size={52} ring={isCurrentUser} />
            <View style={styles.creatorCopy}>
              <View style={styles.creatorNameRow}>
                <Text variant="h3" numberOfLines={1} style={styles.creatorName}>
                  {creator?.fullName ?? 'Student'}
                </Text>
                {isCurrentUser ? <Badge label="You" tone="accent" /> : null}
              </View>
              <Text variant="caption" color="muted" style={styles.studyLine}>
                {studyLine(creator)}
              </Text>
              <View style={styles.creatorBadges}>
                {creator ? (
                  <VerificationBadge status={creator.verificationStatus} />
                ) : (
                  <Badge label="Verification unknown" tone="neutral" />
                )}
                <Badge
                  label={APP.launchCollege.shortName}
                  tone="neutral"
                  icon="school-outline"
                />
              </View>
            </View>
          </View>

          {creator?.bio ? (
            <Text variant="bodySm" color="secondary" style={styles.bio}>
              {creator.bio}
            </Text>
          ) : null}

          <Divider />
          <Text variant="caption" color="muted" style={styles.disclaimer}>
            College verification confirms an email domain — it is not a safety guarantee.
          </Text>
        </Card>

        <Card>
          <Text variant="h3">Pickup & notes</Text>

          <View style={styles.noteRow}>
            <View style={styles.noteIcon}>
              <Ionicons name="location-outline" size={17} color={colors.info} />
            </View>
            <View style={styles.noteCopy}>
              <Text variant="label">Pickup point</Text>
              <Text variant="bodySm" color="secondary" style={styles.noteText}>
                {listing.origin}
                {listing.originDetail ? ` · ${listing.originDetail}` : ''}
              </Text>
            </View>
          </View>

          <Divider />

          <View style={styles.noteRow}>
            <View style={styles.noteIcon}>
              <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.accent} />
            </View>
            <View style={styles.noteCopy}>
              <Text variant="label">Notes from {firstName(creatorName)}</Text>
              <Text variant="bodySm" color="secondary" style={styles.noteText}>
                {listing.notes ?? 'No extra notes.'}
              </Text>
            </View>
          </View>
        </Card>

        <Card style={styles.safety}>
          <View style={styles.safetyRow}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.success} />
            <Text variant="caption" color="secondary" style={styles.safetyText}>
              Zoomies coordinates students and processes no payments. Confirm the pickup
              point and contribution directly with the host.
            </Text>
          </View>
        </Card>

        <Text variant="caption" color="muted" align="center" style={styles.notice}>
          {MOCK_NOTICE}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[3],
    paddingBottom: spacing[8],
  },
  page: {
    gap: spacing[4],
    paddingTop: spacing[3],
  },
  banner: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing[4],
    gap: spacing[3],
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  bannerIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCopy: {
    flex: 1,
  },
  bannerText: {
    marginTop: -spacing[1],
  },
  bannerBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing[3],
  },
  rail: {
    width: 10,
    alignItems: 'center',
    paddingVertical: spacing[1],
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
    flex: 1,
    minHeight: spacing[6],
    width: 1,
    backgroundColor: colors.border,
    marginVertical: spacing[1],
  },
  routeCopy: {
    flex: 1,
    gap: spacing[4],
  },
  routeStop: {
    marginTop: spacing[1],
  },
  distance: {
    marginTop: spacing[3],
  },
  detailList: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  creatorCopy: {
    flex: 1,
  },
  creatorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  creatorName: {
    flexShrink: 1,
  },
  studyLine: {
    marginTop: 2,
  },
  creatorBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  bio: {
    marginTop: spacing[4],
  },
  disclaimer: {
    marginTop: spacing[3],
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    paddingVertical: spacing[3],
  },
  noteIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteCopy: {
    flex: 1,
  },
  noteText: {
    marginTop: 2,
  },
  safety: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  safetyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  safetyText: {
    flex: 1,
  },
  footer: {
    gap: spacing[2],
    paddingBottom: spacing[2],
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.info,
    backgroundColor: colors.infoSoft,
  },
  previewText: {
    flex: 1,
  },
  notice: {
    paddingHorizontal: spacing[4],
  },
});
