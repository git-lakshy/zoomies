import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolateColor,
  SlideInLeft,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';
import { SKY_STOPS, skyAt, sunHeight } from '@/lib/sky';

import { art, vehicles, type VehicleName } from './art';

const ROAD = 50;
const WHEEL = 22;
/** One wheel turn covers 2πr of road. */
const DEGREES_PER_PIXEL = 360 / (Math.PI * WHEEL);

export interface StreetProps {
  height: number;
  /** Road covered so far. The world slides by this much and the wheels turn to match. */
  distance: SharedValue<number>;
  /** Hour of day for the sky. Pass a shared value to blend it live. */
  hour: number | SharedValue<number>;
  /** Who the scene is about: a cab, someone's own car, or a student waiting at the kerb. */
  star?: 'cab' | 'car' | 'waver';
  /** Passengers in the back seat, 0 to 2. */
  riders?: number;
  /** Drive in from the left when it first appears. */
  arrive?: boolean;
  cabLeft?: number;
  traffic?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The road outside the main gate. Every layer is one flat image moved with `transform`,
 * so nothing is redrawn or laid out again while it runs.
 */
export function Street({
  height,
  distance,
  hour,
  star = 'cab',
  riders = 0,
  arrive = false,
  cabLeft = 36,
  traffic = false,
  children,
  style,
}: StreetProps) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const fixed = typeof hour === 'number' ? hour : null;
  const live = typeof hour === 'number' ? null : hour;

  const sky = useAnimatedStyle(() =>
    live
      ? { backgroundColor: interpolateColor(live.get(), SKY_STOPS.hours, SKY_STOPS.color) }
      : { backgroundColor: skyAt(fixed ?? 12).color },
  );
  const sun = useAnimatedStyle(() => {
    const now = live ? live.get() : (fixed ?? 12);
    const up = sunHeight(now);
    return {
      opacity: up > -0.12 ? 1 : 0,
      transform: [
        { translateX: (now - 12) * 9 },
        { translateY: -up * (height - ROAD - 62) * 0.62 },
      ],
    };
  });
  const dark = useAnimatedStyle(() => {
    const now = live ? live.get() : (fixed ?? 12);
    const up = sunHeight(now);
    return { opacity: Math.min(1, Math.max(0, -up * 3 + 0.1)) };
  });
  const cab = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.sin(distance.get() / 17) * 0.9 }],
  }));

  return (
    <Animated.View style={[styles.sky, { height }, sky, style]}>
      <Animated.View style={[styles.sun, sun]} />
      <Animated.View style={[StyleSheet.absoluteFill, dark]}>
        <View style={styles.moon} />
        <Strip
          source={art.skylineLit}
          tile={640}
          height={120}
          bottom={ROAD + 16}
          {...{ distance, width }}
          rate={0.12}
        />
      </Animated.View>
      <Skyline distance={distance} width={width} hour={hour} />
      <Strip
        source={art.street}
        tile={760}
        height={100}
        bottom={ROAD - 1}
        {...{ distance, width }}
        rate={0.8}
      />
      <Animated.View pointerEvents="none" style={[styles.nightfall, dark]} />

      <View style={styles.road} />
      <Strip
        source={art.kerb}
        tile={640}
        height={7}
        bottom={ROAD - 5}
        {...{ distance, width }}
        rate={1}
      />
      {traffic ? (
        <>
          <Passing name="bus" gap={1500} start={760} rate={0.62} {...{ distance, width }} />
          <Passing name="auto" gap={1100} start={384} rate={0.36} {...{ distance, width }} />
          <Passing name="scooter" gap={1300} start={-260} rate={-0.3} {...{ distance, width }} />
        </>
      ) : null}
      <Strip
        source={art.lane}
        tile={640}
        height={3}
        bottom={15}
        {...{ distance, width }}
        rate={1.1}
      />

      {star === 'waver' ? (
        <Image
          source={vehicles.waver.source}
          accessible={false}
          style={[styles.waver, { left: cabLeft + 40 }]}
        />
      ) : (
        <Animated.View
          entering={arrive && !still ? SlideInLeft.duration(1100) : undefined}
          style={[styles.cab, { left: cabLeft }]}
        >
          <Animated.View style={cab}>
            <Image
              source={star === 'car' ? art.car : art.cab}
              accessible={false}
              style={styles.cabBody}
            />
            {riders > 0 ? (
              <Image source={art.riderA} accessible={false} style={styles.rider} />
            ) : null}
            {riders > 1 ? (
              <Image
                source={art.riderB}
                accessible={false}
                style={[styles.rider, star === 'car' ? styles.farBack : null]}
              />
            ) : null}
          </Animated.View>
          <Wheel left={18} distance={distance} />
          <Wheel left={91.4} distance={distance} />
        </Animated.View>
      )}
      {children}
    </Animated.View>
  );
}

function Skyline({
  distance,
  width,
  hour,
}: {
  distance: SharedValue<number>;
  width: number;
  hour: number | SharedValue<number>;
}) {
  const same = {
    distance,
    width,
    source: art.skyline,
    tile: 640,
    height: 120,
    bottom: ROAD + 16,
    rate: 0.12,
  };
  if (typeof hour === 'number') return <Strip {...same} tint={skyAt(hour).far} />;
  // While the hour is moving, the skyline is a veil of ink. It reads on every sky.
  return <Strip {...same} tint={colors.ink} opacity={0.16} />;
}

function Strip({
  source,
  tile,
  height,
  bottom,
  rate,
  distance,
  width,
  tint,
  opacity = 1,
}: {
  source: number;
  tile: number;
  height: number;
  bottom: number;
  rate: number;
  distance: SharedValue<number>;
  width: number;
  tint?: string;
  opacity?: number;
}) {
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: -((distance.get() * rate) % tile) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.strip, { bottom, height, opacity }, slide]}>
      {Array.from({ length: Math.ceil(width / tile) + 1 }, (_, index) => (
        <Image
          key={index}
          source={source}
          accessible={false}
          tintColor={tint}
          style={{ width: tile, height }}
        />
      ))}
    </Animated.View>
  );
}

/** A vehicle in the far lane. Positive rates get overtaken, negative ones overtake. */
function Passing({
  name,
  gap,
  start,
  rate,
  distance,
  width,
}: {
  name: VehicleName;
  gap: number;
  start: number;
  rate: number;
  distance: SharedValue<number>;
  width: number;
}) {
  const vehicle = vehicles[name];
  const lap = width + gap;
  const slide = useAnimatedStyle(() => {
    const raw = (start - distance.get() * rate) % lap;
    const wrapped = raw < 0 ? raw + lap : raw;
    return { transform: [{ translateX: wrapped - vehicle.width - 40 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.passing, slide]}>
      <Image
        source={vehicle.source}
        accessible={false}
        style={{ width: vehicle.width, height: vehicle.height }}
      />
    </Animated.View>
  );
}

function Wheel({ left, distance }: { left: number; distance: SharedValue<number> }) {
  const roll = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(distance.get() * DEGREES_PER_PIXEL) % 360}deg` }],
  }));
  return (
    <Animated.View style={[styles.wheel, { left }, roll]}>
      <Image source={art.wheel} accessible={false} style={styles.wheelArt} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sky: { overflow: 'hidden' },
  strip: { position: 'absolute', left: 0, flexDirection: 'row' },
  sun: {
    position: 'absolute',
    bottom: ROAD + 24,
    left: '62%',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF3C4',
  },
  moon: {
    position: 'absolute',
    top: '22%',
    right: '16%',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F6EBCB',
  },
  nightfall: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: ROAD,
    height: 100,
    backgroundColor: 'rgba(26, 35, 80, 0.46)',
  },
  road: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: ROAD,
    backgroundColor: colors.road,
  },
  passing: { position: 'absolute', left: 0, bottom: 26 },
  cab: { position: 'absolute', bottom: 7, width: 132, height: 62 },
  cabBody: { width: 132, height: 62 },
  rider: { position: 'absolute', left: 0, top: 0, width: 132, height: 62 },
  farBack: { left: -14 },
  waver: { position: 'absolute', bottom: ROAD - 4, width: 40, height: 56 },
  wheel: { position: 'absolute', top: 38, width: WHEEL, height: WHEEL },
  wheelArt: { width: WHEEL, height: WHEEL },
});
