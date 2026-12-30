import { useEffect } from 'react';
import {
  Easing,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

/** Pixels of road per millisecond at full speed. */
const PACE = 0.19;

/**
 * Distance travelled by the cab, counted on the UI thread. It pulls away when `moving` turns on,
 * brakes when it turns off, and the frame loop stops completely once the cab is parked.
 */
export function useDrive(moving: boolean): SharedValue<number> {
  const still = useReducedMotion();
  const distance = useSharedValue(0);
  const speed = useSharedValue(0);
  const loop = useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    distance.set(distance.get() + speed.get() * Math.min(timeSincePreviousFrame ?? 16, 48));
  }, false);

  const driving = moving && !still;
  useEffect(() => {
    if (driving) {
      loop.setActive(true);
      speed.set(withTiming(PACE, { duration: 450 }));
      return;
    }
    speed.set(withTiming(0, { duration: 900, easing: Easing.out(Easing.quad) }));
    const parked = setTimeout(() => loop.setActive(false), 960);
    return () => clearTimeout(parked);
  }, [driving, loop, speed]);

  return distance;
}
