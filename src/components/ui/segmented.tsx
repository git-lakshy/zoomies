import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors, motion, radius } from '@/constants/theme';

import { Tap } from './tap';
import { Text } from './text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/** Two to four choices where one is always on. The thumb slides, nothing relayouts. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  onPage = false,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  onPage?: boolean;
}) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const cell = width > 0 ? (width - 8) / options.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.set(withTiming(index * cell, { duration: still ? 0 : motion.quick }));
  }, [cell, index, still, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: onPage ? colors.card : colors.well }]}
    >
      {cell > 0 ? <Animated.View style={[styles.thumb, { width: cell }, thumb]} /> : null}
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Tap
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: on }}
            depth={0.98}
            onPress={() => onChange(option.value)}
            style={styles.cell}
          >
            <Text variant="label" color={on ? 'white' : 'soft'} numberOfLines={1}>
              {option.label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4, borderRadius: radius.md },
  thumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radius.md - 4,
    backgroundColor: colors.ink,
  },
  cell: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
});
