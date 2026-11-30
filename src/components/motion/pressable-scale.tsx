import { type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { moveTo } from '@/components/motion/spring';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({
  children,
  style,
  disabled,
  ...rest
}: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!reduced && !disabled) moveTo(scale, 0.97);
        rest.onPressIn?.(event);
      }}
      onPressOut={(event) => {
        moveTo(scale, 1);
        rest.onPressOut?.(event);
      }}
      style={[animated, style]}
    >
      {children}
    </AnimatedPressable>
  );
}
