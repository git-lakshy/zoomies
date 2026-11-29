import type { ReactNode } from 'react';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

export function Enter({ index = 0, children }: { index?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <Animated.View
      entering={FadeInDown.duration(220)
        .delay(Math.min(index, 6) * 36)
        .springify()
        .damping(18)
        .stiffness(220)}
    >
      {children}
    </Animated.View>
  );
}
