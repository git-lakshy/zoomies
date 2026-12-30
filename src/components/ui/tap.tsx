import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface TapProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How far it shrinks while held. */
  depth?: number;
}

/** Every pressable surface. It gives a little under the finger, on the UI thread. */
export function Tap({
  children,
  style,
  depth = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: TapProps) {
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const press = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!still) scale.set(withTiming(depth, { duration: motion.press }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withTiming(1, { duration: motion.quick }));
        onPressOut?.(event);
      }}
      style={[style, press]}
    >
      {children}
    </AnimatedPressable>
  );
}
