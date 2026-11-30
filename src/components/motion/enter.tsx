import type { ReactNode } from 'react';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

export function Enter({ index = 0, children }: { index?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <Animated.View entering={FadeInDown.duration(180).delay(Math.min(index, 4) * 30)}>
      {children}
    </Animated.View>
  );
}
