import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { Street } from '@/components/scene/street';
import { IconButton, Text } from '@/components/ui';
import { colors, layout, space } from '@/constants/theme';
import { clockParts } from '@/lib/format';
import { tick } from '@/lib/haptics';
import { hourOf, skyAt } from '@/lib/sky';

/** Fifteen minutes of road. */
const STEP = 17;
const HOUR = STEP * 4;
const LAST = 95;
const HEIGHT = 300;

const toTime = (quarter: number) =>
  `${String(Math.floor(quarter / 4)).padStart(2, '0')}:${String((quarter % 4) * 15).padStart(2, '0')}`;

/**
 * Pick a departure time by dragging the road. The cab stays put, the street slides past and the
 * sky turns with the hour, all driven from the scroll position on the UI thread. While a finger is
 * down only the clock re-renders. The form hears about the time once the road comes to rest.
 */
export function TimeRoad({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const window = useWindowDimensions();
  const width = Math.min(window.width, layout.maxWidth);
  const [first] = useState(() => Math.round(hourOf(value) * 4));
  const road = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(first * STEP);
  const hour = useDerivedValue(() => Math.min(24, Math.max(0, x.get() / HOUR)));
  const onScroll = useAnimatedScrollHandler((event) => {
    x.set(event.contentOffset.x);
  });

  const tell = useRef(onChange);
  useEffect(() => {
    tell.current = onChange;
  });
  const waiting = useRef<{ time: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const flush = useCallback(() => {
    if (!waiting.current) return;
    clearTimeout(waiting.current.timer);
    const { time } = waiting.current;
    waiting.current = null;
    tell.current(time);
  }, []);
  const pass = useCallback(
    (time: string) => {
      if (waiting.current) clearTimeout(waiting.current.timer);
      waiting.current = { time, timer: setTimeout(flush, 120) };
    },
    [flush],
  );
  // Leaving the step before the road has settled still counts.
  useEffect(() => flush, [flush]);

  const nudge = (by: number) => {
    scheduleOnUI(() => {
      'worklet';
      const next = Math.min(LAST, Math.max(0, Math.round(x.get() / STEP) + by));
      scrollTo(road, next * STEP, 0, true);
    });
  };

  // contentOffset is ignored on the web, so the first position is set by hand.
  useEffect(() => {
    const placed = setTimeout(() => {
      scheduleOnUI(() => {
        'worklet';
        scrollTo(road, first * STEP, 0, false);
      });
    }, 60);
    return () => clearTimeout(placed);
  }, [first, road]);

  return (
    <View style={styles.frame}>
      <Street height={HEIGHT} distance={x} hour={hour} riders={2} cabLeft={width / 2 - 66}>
        <Animated.ScrollView
          ref={road}
          horizontal
          onScroll={onScroll}
          scrollEventThrottle={16}
          snapToInterval={STEP}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: first * STEP, y: 0 }}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{ width: LAST * STEP + width }}
        >
          {Array.from({ length: 24 }, (_, index) => (
            <View
              key={index}
              pointerEvents="none"
              style={[styles.hour, { left: width / 2 + index * HOUR - 24 }]}
            >
              <Text variant="tiny" color="white">
                {index % 12 === 0 ? 12 : index % 12} {index < 12 ? 'AM' : 'PM'}
              </Text>
            </View>
          ))}
        </Animated.ScrollView>
        <Clock x={x} first={first} onStep={pass} onNudge={nudge} />
      </Street>
    </View>
  );
}

/** The big time over the sky. It has its own state so a drag re-renders nothing else. */
function Clock({
  x,
  first,
  onStep,
  onNudge,
}: {
  x: SharedValue<number>;
  first: number;
  onStep: (time: string) => void;
  onNudge: (by: number) => void;
}) {
  const [quarter, setQuarter] = useState(first);
  const step = (next: number) => {
    setQuarter(next);
    onStep(toTime(next));
    if (next % 4 === 0) tick();
  };
  useAnimatedReaction(
    () => Math.min(LAST, Math.max(0, Math.round(x.get() / STEP))),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(step, now);
    },
  );

  const { clock, period } = clockParts(toTime(quarter));
  const ink = skyAt(quarter / 4).text === 'ink' ? colors.ink : colors.white;
  return (
    <View pointerEvents="box-none" style={styles.read}>
      <IconButton
        name="remove"
        label="15 minutes earlier"
        fill="rgba(255,255,255,0.88)"
        onPress={() => onNudge(-1)}
      />
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Departure time"
        accessibilityValue={{ text: `${clock} ${period}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          onNudge(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        pointerEvents="none"
        style={styles.time}
      >
        <Text style={[styles.clock, { color: ink }]}>{clock}</Text>
        <Text variant="heading" style={{ color: ink }}>
          {period}
        </Text>
      </View>
      <IconButton
        name="add"
        label="15 minutes later"
        fill="rgba(255,255,255,0.88)"
        onPress={() => onNudge(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  hour: { position: 'absolute', bottom: -1, width: 48, alignItems: 'center' },
  read: {
    position: 'absolute',
    top: space.lg,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  time: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    minWidth: 190,
  },
  clock: {
    fontFamily: 'AnekLatin_800ExtraBold',
    fontSize: 58,
    lineHeight: 62,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
});
