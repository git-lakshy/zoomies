import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { VehicleName } from '@/components/scene/art';
import { Vehicle } from '@/components/scene/vehicle';
import { colors } from '@/constants/theme';

const RIDE = 46;

/** Progress through a form: a small vehicle drives to the next stop. */
export function StepRoad({
  step,
  steps,
  vehicle,
}: {
  step: number;
  steps: number;
  vehicle: VehicleName;
}) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const wide = vehicle === 'waver' ? 20 : RIDE;
  const track = Math.max(0, width - wide);

  useEffect(() => {
    x.set(
      withTiming((step / (steps - 1)) * track, {
        duration: still ? 0 : 520,
        easing: Easing.bezier(0.3, 0, 0.15, 1),
      }),
    );
  }, [step, steps, still, track, x]);

  const drive = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const paved = useAnimatedStyle(() => ({
    transform: [{ scaleX: track > 0 ? x.get() / track : 0 }],
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step + 1} of ${steps}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.wrap}
    >
      <Animated.View style={drive}>
        <Vehicle name={vehicle} width={wide} />
      </Animated.View>
      <View style={styles.road}>
        <Animated.View style={[styles.paved, paved]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minHeight: 32, justifyContent: 'flex-end' },
  road: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line },
  paved: { height: 5, backgroundColor: colors.ink, transformOrigin: 'left' },
});
