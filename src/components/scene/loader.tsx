import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { colors, space } from '@/constants/theme';

import type { VehicleName } from './art';
import { Vehicle } from './vehicle';

const DASH = 24;

const bob = {
  animationName: {
    '0%': { transform: [{ translateY: 0 }] },
    '50%': { transform: [{ translateY: -1.5 }] },
    '100%': { transform: [{ translateY: 0 }] },
  },
  animationDuration: 320,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
} as const;

const slide = {
  animationName: {
    from: { transform: [{ translateX: 0 }] },
    to: { transform: [{ translateX: -DASH }] },
  },
  animationDuration: 260,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'linear',
} as const;

/**
 * Small loader for inner screens. Two transforms: the dashes slide back and the vehicle bobs.
 * Each screen passes its own vehicle.
 */
export function Loader({ vehicle = 'auto', label }: { vehicle?: VehicleName; label: string }) {
  const still = useReducedMotion();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.wrap}>
      <View style={styles.track}>
        <Animated.View style={[styles.vehicle, still ? null : bob]}>
          <Vehicle
            name={vehicle}
            width={vehicle === 'bus' ? 92 : vehicle === 'scooter' ? 44 : 64}
          />
        </Animated.View>
        <Animated.View style={[styles.dashes, still ? null : slide]}>
          {Array.from({ length: 9 }, (_, index) => (
            <View key={index} style={styles.dash} />
          ))}
        </Animated.View>
      </View>
      <Text variant="small" color="soft" align="center">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.md, paddingVertical: space.huge },
  track: { width: 156, height: 54, overflow: 'hidden', justifyContent: 'flex-end' },
  vehicle: { alignSelf: 'center', marginBottom: 2 },
  dashes: { flexDirection: 'row', height: 3 },
  dash: {
    width: 14,
    height: 3,
    borderRadius: 2,
    marginRight: DASH - 14,
    backgroundColor: colors.ink,
  },
});
