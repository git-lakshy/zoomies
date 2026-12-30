import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Street } from '@/components/scene/street';
import { Wordmark } from '@/components/scene/wordmark';
import { Button, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, layout, radius, space } from '@/constants/theme';

/** One day, one ride. The hour is the sky behind each line. */
const beats = [
  {
    hour: 6.4,
    title: 'Someone’s already going.',
    body: `The airport at 5 AM, Majestic on a Friday, home for the weekend. There is probably a ${APP.college.short} student with an empty seat.`,
  },
  {
    hour: 12.5,
    title: 'Ask for the seat.',
    body: 'See who is driving, what year they’re in and what it costs. They say yes or no, and nothing is booked until they do.',
  },
  {
    hour: 18.1,
    title: 'Split it and go.',
    body: 'Fix the pickup in the ride chat and pay each other directly. Zoomies never touches the money.',
  },
];
/** Read on the UI thread, where a callback such as `map` takes would crash the app. */
const hours = beats.map((one) => one.hour);

/**
 * The opening story. Swiping drives the cab: the road, the hour and the passengers all follow the
 * scroll position, so it runs without React re-rendering.
 */
export function Story() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const width = window.width;
  // Short phones give the words the room first.
  const scene = Math.max(210, Math.min(470, window.height - 424));
  const x = useSharedValue(0);
  const [beat, setBeat] = useState(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    x.set(event.contentOffset.x);
  });
  // A passenger gets in at each stop.
  useAnimatedReaction(
    () => Math.min(beats.length - 1, Math.max(0, Math.round(x.get() / width))),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setBeat, now);
    },
  );
  const distance = useDerivedValue(() => x.get() * 1.7);
  const hour = useDerivedValue(() => interpolate(x.get() / width, [0, 1, 2], hours, 'clamp'));

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <Street
        height={scene}
        distance={distance}
        hour={hour}
        riders={beat}
        arrive
        cabLeft={Math.min(width, layout.maxWidth) / 2 - 66}
      >
        <View style={[styles.top, { paddingTop: insets.top + space.lg }]}>
          <Wordmark height={52} distance={distance} />
        </View>
      </Street>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.pages}
      >
        {beats.map((one) => (
          <View key={one.title} style={[styles.page, { width }]}>
            <View style={styles.words}>
              <Text variant="hero" accessibilityRole="header">
                {one.title}
              </Text>
              <Text color="soft">{one.body}</Text>
            </View>
          </View>
        ))}
      </Animated.ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }]}>
        <View
          accessible
          accessibilityLabel={`Page ${beat + 1} of ${beats.length}`}
          style={styles.stops}
        >
          {beats.map((one, index) => (
            <Stop key={one.title} index={index} x={x} width={width} />
          ))}
        </View>
        <Button
          label="Join with your college email"
          onPress={() => router.push('/(auth)/sign-up')}
        />
        <View style={styles.pair}>
          <Button
            label="Log in"
            kind="soft"
            onPage
            size="md"
            grow
            onPress={() => router.push('/(auth)/login')}
          />
          <Button
            label="Look around"
            kind="soft"
            onPage
            size="md"
            grow
            onPress={() => router.push('/(tabs)/home')}
          />
        </View>
      </View>
    </View>
  );
}

function Stop({ index, x, width }: { index: number; x: SharedValue<number>; width: number }) {
  const look = useAnimatedStyle(() => {
    const near = interpolate(Math.abs(x.get() / width - index), [0, 1], [1, 0], 'clamp');
    return { opacity: 0.2 + near * 0.8 };
  });
  return <Animated.View style={[styles.stop, look]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  top: { alignItems: 'center' },
  pages: { flex: 1 },
  page: { alignItems: 'center', paddingHorizontal: space.xl, paddingTop: space.xl },
  words: { width: '100%', maxWidth: 460, gap: space.md },
  actions: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
  },
  stops: { flexDirection: 'row', gap: 5, marginBottom: 2 },
  stop: { width: 24, height: 5, borderRadius: radius.full, backgroundColor: colors.ink },
  pair: { flexDirection: 'row', gap: space.sm },
});
