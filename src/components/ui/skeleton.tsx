import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, spacing } from '@/constants/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = radius.sm,
  style,
}: SkeletonProps) {
  const reduced = useReducedMotion();
  const slide = useSharedValue(-1);

  useEffect(() => {
    if (reduced) return;
    slide.value = withRepeat(withTiming(1, { duration: 900 }), -1, false);
  }, [reduced, slide]);

  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: `${slide.value * 120}%` }],
  }));

  return (
    <View
      accessibilityLabel="Loading"
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.border,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {reduced ? null : (
        <Animated.View style={[styles.shine, shine]} />
      )}
    </View>
  );
}

export function SkeletonRows({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.rows}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={36} height={36} borderRadius={18} />
          <View style={styles.copy}>
            <Skeleton width="46%" height={14} />
            <Skeleton width="72%" height={18} />
            <Skeleton width="38%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '40%',
    backgroundColor: colors.surface,
    opacity: 0.55,
  },
  rows: {
    gap: spacing[4],
    paddingVertical: spacing[3],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[3],
    alignItems: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing[2],
  },
});
