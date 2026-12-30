import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAlerts, useLiveReload } from '@/components/alerts/alerts-provider';
import { useAuth } from '@/components/auth/auth-provider';
import { NextRide } from '@/components/home/next-ride';
import { PreviewNote } from '@/components/home/preview-note';
import { Screen } from '@/components/layout/screen';
import { AskCard } from '@/components/ride/ask-card';
import { RideCard } from '@/components/ride/ride-card';
import { useInterest } from '@/components/ride/use-interest';
import { Street } from '@/components/scene/street';
import { useDrive } from '@/components/scene/use-drive';
import { Wordmark } from '@/components/scene/wordmark';
import {
  Avatar,
  Button,
  Chip,
  ChipRow,
  Empty,
  ErrorNote,
  Icon,
  IconButton,
  RideSkeleton,
  Tap,
  Text,
} from '@/components/ui';
import { QUICK_PLACES } from '@/constants/places';
import { colors, layout, radius, space } from '@/constants/theme';
import { firstName } from '@/lib/format';
import { scheduleReminders } from '@/lib/notify';
import { loadHome } from '@/lib/pages';
import { hourNow, skyAt } from '@/lib/sky';
import { useLoad } from '@/lib/use-load';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { profile } = useAuth();
  const { notes } = useAlerts();
  const home = useLoad(`home ${profile?.id}`, async () => (profile ? loadHome(profile) : null));
  useLiveReload(home.reload);
  const distance = useDrive(focused && (home.loading || home.refreshing));
  const hour = hourNow();
  const light = skyAt(hour).text === 'white';
  const ink = light ? colors.white : colors.ink;
  const { data } = home;
  const mark = useInterest((change) =>
    home.setData((old) => old && { ...old, leaving: old.leaving.map(change) }),
  );

  useEffect(() => {
    if (data) scheduleReminders(data.trips).catch(() => undefined);
  }, [data]);

  return (
    <Screen
      edges={[]}
      refreshing={home.refreshing}
      onRefresh={home.refresh}
      contentStyle={styles.content}
    >
      {focused ? <StatusBar style={light ? 'light' : 'dark'} /> : null}
      <Street
        height={insets.top + 326}
        distance={distance}
        hour={hour}
        riders={2}
        traffic
        style={styles.scene}
      >
        <View style={[styles.sky, { paddingTop: insets.top + space.sm }]}>
          <View style={styles.bar}>
            <Wordmark height={34} color={ink} distance={distance} />
            <View style={styles.tools}>
              <IconButton
                name="notifications-outline"
                label={notes ? `Alerts, ${notes} new` : 'Alerts'}
                color={ink}
                marked={notes > 0}
                onPress={() => router.push('/notifications')}
              />
              <Tap
                accessibilityLabel="Your profile"
                depth={0.92}
                onPress={() => router.push('/profile')}
              >
                <Avatar name={profile?.fullName ?? ''} uri={profile?.avatarUrl} size={40} />
              </Tap>
            </View>
          </View>
          <Text variant="title" accessibilityRole="header" numberOfLines={1} style={{ color: ink }}>
            {profile ? `Where to, ${firstName(profile.fullName)}?` : 'Where to?'}
          </Text>
          <Tap
            accessibilityLabel="Search for a ride"
            depth={0.985}
            onPress={() => router.push('/find-ride')}
            style={styles.search}
          >
            <Icon name="search" size={21} />
            <Text color="muted" numberOfLines={1} style={styles.grow}>
              Airport, Majestic, home
            </Text>
          </Tap>
        </View>
      </Street>

      <View style={styles.page}>
        <ChipRow>
          {QUICK_PLACES.map((place) => (
            <Chip
              key={place.name}
              label={place.short}
              icon={place.icon}
              onPress={() =>
                router.push({ pathname: '/search-results', params: { destination: place.name } })
              }
            />
          ))}
        </ChipRow>
        <PreviewNote />
        {home.error ? <ErrorNote message={home.error} onRetry={home.retry} /> : null}
        {home.loading ? <RideSkeleton /> : null}

        {data ? (
          <>
            {data.next ? <NextRide trip={data.next} chatId={data.chatId} /> : null}
            {data.asks.map((ask) => (
              <AskCard key={ask.id} ask={ask} showRide onDone={home.reload} />
            ))}
            <View style={styles.head}>
              <Text variant="heading" accessibilityRole="header" style={styles.grow}>
                Leaving soon
              </Text>
              <Button
                label="See all"
                kind="plain"
                size="sm"
                onPress={() => router.push('/(tabs)/board')}
              />
            </View>
            {data.leaving.length > 0 ? (
              data.leaving.map((row, index) => (
                <RideCard
                  key={row.listing.id}
                  record={row}
                  index={index}
                  onInterest={() => mark(row)}
                />
              ))
            ) : (
              <Empty
                vehicle="auto"
                title="Nobody has posted yet"
                message="Rides from your college show up here. Yours could be the first."
                action="Post a ride"
                onAction={() => router.push('/offer-ride')}
                second="I need a seat"
                onSecond={() => router.push('/looking-for-ride')}
              />
            )}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 0, gap: 0 },
  scene: { width: '100%' },
  sky: { gap: space.md, paddingHorizontal: layout.gutter },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  grow: { flex: 1 },
  page: { gap: space.lg, paddingHorizontal: layout.gutter, paddingTop: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', marginTop: space.xs, marginRight: -space.md },
});
