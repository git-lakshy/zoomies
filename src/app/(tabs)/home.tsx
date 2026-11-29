import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { DemoStateSwitch, type DemoState } from '@/components/dev/demo-state-switch';
import { ActivityRow } from '@/components/home/activity-row';
import { QuickActionCard } from '@/components/home/quick-action-card';
import { UpcomingJourneyCard } from '@/components/home/upcoming-journey-card';
import { Screen } from '@/components/layout/screen';
import { ListingCard } from '@/components/listing/listing-card';
import {
  Avatar,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  SectionHeader,
  Skeleton,
  Text,
} from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import {
  activity,
  currentUser,
  currentUserId,
  getCreator,
  getListing,
  getPendingRequestCount,
  getUpcomingJourneys,
  MOCK_NOTICE,
  suggestedMatches,
  unreadNotificationCount,
} from '@/data/mock';
import { firstName, formatLongDate } from '@/lib/format';
import type { MatchSuggestion, StudentProfile, TravelListing } from '@/types/domain';

interface SuggestionView {
  match: MatchSuggestion;
  listing: TravelListing;
  creator?: StudentProfile;
}

/** Resolve mock match records to full listings, skipping anything missing. */
const suggestionViews: SuggestionView[] = suggestedMatches.reduce<SuggestionView[]>(
  (accumulator, match) => {
    const listing = getListing(match.listingId);
    if (!listing) return accumulator;
    accumulator.push({ match, listing, creator: getCreator(listing) });
    return accumulator;
  },
  [],
);

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const [demoState, setDemoState] = useState<DemoState>('ready');

  const journeys = getUpcomingJourneys(currentUserId);
  const offline = demoState === 'offline';
  // Signed-in students see their real name; demo mode keeps the mock persona.
  const displayName = profile?.full_name ?? currentUser.fullName;
  const firstNameOnly = firstName(displayName);

  return (
    <Screen scroll edges={['top']} contentContainerStyle={styles.content}>
      <View style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text variant="overline" color="muted" numberOfLines={1}>
              {APP.launchCollege.shortName} · {formatLongDate()}
            </Text>
            <Text variant="h2" numberOfLines={1} style={styles.greeting}>
              Hey, {firstNameOnly}
            </Text>
            <Text variant="bodySm" color="secondary">
              Where are you headed today?
            </Text>
          </View>

          <View style={styles.headerActions}>
            <View>
              <IconButton
                name="notifications-outline"
                accessibilityLabel={
                  unreadNotificationCount > 0
                    ? `Notifications, ${unreadNotificationCount} unread`
                    : 'Notifications'
                }
                onPress={() => router.push('/notifications')}
              />
              {unreadNotificationCount > 0 ? <View style={styles.notificationDot} /> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open your profile"
              onPress={() => router.push('/(tabs)/profile')}
              hitSlop={6}
            >
              <Avatar name={displayName} size={44} ring uri={currentUser.avatarUrl} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.actionsRow}>
            <QuickActionCard
              title="Find a ride"
              subtitle="See who's going your way"
              icon="search-outline"
              tone="info"
              onPress={() => router.push('/find-ride')}
              disabled={offline}
            />
            <QuickActionCard
              title="Offer a ride"
              subtitle="Share your empty seats"
              icon="car-sport-outline"
              tone="accent"
              onPress={() => router.push('/offer-ride')}
              disabled={offline}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Post a request looking for a ride"
            onPress={() => router.push('/looking-for-ride')}
            disabled={offline}
            style={({ pressed }) => [
              styles.requestLink,
              offline ? { opacity: 0.45 } : pressed ? { opacity: 0.75 } : null,
            ]}
          >
            <Ionicons
              name="people-outline"
              size={17}
              color={offline ? colors.textMuted : colors.info}
            />
            <Text variant="label" color={offline ? 'muted' : 'primary'} style={styles.requestText}>
              Looking for a ride? Post a request
            </Text>
            <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
          </Pressable>
        </View>

        {demoState === 'loading' ? (
          <View style={styles.section}>
            <SectionHeader title="Suggested for you" subtitle="Finding students on your route…" />
            <View style={styles.stack}>
              {[0, 1].map((index) => (
                <Card key={index}>
                  <View style={styles.skeletonRow}>
                    <Skeleton width={48} height={48} borderRadius={24} />
                    <View style={styles.skeletonLines}>
                      <Skeleton width="70%" height={14} />
                      <Skeleton width="45%" height={12} />
                      <Skeleton width="85%" height={12} />
                    </View>
                  </View>
                </Card>
              ))}
            </View>
            <LoadingState label="Matching your route, date and time…" />
          </View>
        ) : null}

        {demoState === 'offline' ? (
          <Card padded={false}>
            <ErrorState
              title="You're offline"
              message="Reconnect to see matches, journeys and messages. Nothing you saved has been lost."
              retryLabel="Try again"
              onRetry={() => setDemoState('ready')}
            />
          </Card>
        ) : null}

        {demoState === 'empty' ? (
          <Card padded={false}>
            <EmptyState
              icon="compass-outline"
              title="Your route is quiet"
              message="No matches yet. Post a ride or a request and we'll surface students heading the same way."
              actionLabel="Offer a ride"
              onAction={() => router.push('/offer-ride')}
            />
          </Card>
        ) : null}

        {demoState === 'ready' ? (
          <>
            <View style={styles.section}>
              <SectionHeader
                title="Suggested for you"
                subtitle="Based on your airport ride tonight"
                actionLabel="Explore"
                onAction={() => router.push('/(tabs)/explore')}
              />
              <View style={styles.stack}>
                {suggestionViews.slice(0, 2).map(({ match, listing, creator }) => (
                  <ListingCard
                    key={match.id}
                    listing={listing}
                    creator={creator}
                    matchScore={match.score}
                    matchReasons={match.reasons}
                    onPress={() =>
                      router.push({ pathname: '/listing/[id]', params: { id: listing.id } })
                    }
                  />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <SectionHeader
                title="Upcoming journeys"
                subtitle="Trips you're hosting or have joined"
                actionLabel="My rides"
                onAction={() => router.push('/(tabs)/my-rides')}
              />
              {journeys.length > 0 ? (
                <View style={styles.stack}>
                  {journeys.map(({ listing, role }) => (
                    <UpcomingJourneyCard
                      key={listing.id}
                      listing={listing}
                      creator={getCreator(listing)}
                      role={role}
                      pendingRequests={getPendingRequestCount(listing.id)}
                      onPress={() =>
                        router.push({ pathname: '/listing/[id]', params: { id: listing.id } })
                      }
                    />
                  ))}
                </View>
              ) : (
                <Card padded={false}>
                  <EmptyState
                    icon="calendar-outline"
                    title="No journeys yet"
                    message="When you offer a ride or join one, it will show up here."
                    actionLabel="Offer a ride"
                    onAction={() => router.push('/offer-ride')}
                  />
                </Card>
              )}
            </View>

            <View style={styles.section}>
              <SectionHeader
                title="Recent activity"
                subtitle="Requests, messages and matches"
              />
              <Card padded={false}>
                <View style={styles.activityList}>
                  {activity.map((item, index) => (
                    <View key={item.id}>
                      {index > 0 ? <Divider /> : null}
                      <ActivityRow item={item} />
                    </View>
                  ))}
                </View>
              </Card>
            </View>
          </>
        ) : null}

        {__DEV__ ? (
          <DemoStateSwitch value={demoState} onChange={setDemoState} />
        ) : null}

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
    paddingBottom: spacing[10],
  },
  page: {
    gap: spacing[8],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  headerCopy: {
    flex: 1,
  },
  greeting: {
    marginTop: spacing[1],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  notificationDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  section: {
    gap: spacing[3],
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  requestLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: 44,
    paddingHorizontal: spacing[3] + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  requestText: {
    flex: 1,
  },
  stack: {
    gap: spacing[3],
  },
  activityList: {
    paddingHorizontal: spacing[4],
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  skeletonLines: {
    flex: 1,
    gap: spacing[2],
  },
  notice: {
    paddingHorizontal: spacing[4],
  },
});
