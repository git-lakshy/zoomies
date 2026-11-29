import {
  type SharedValue,
  withSequence,
  withSpring,
  type WithSpringConfig,
} from 'react-native-reanimated';

export const pressSpring: WithSpringConfig = { damping: 16, stiffness: 280, mass: 0.4 };
export const bumpSpring: WithSpringConfig = { damping: 14, stiffness: 260, mass: 0.45 };

export function moveSpring(value: SharedValue<number>, to: number, config: WithSpringConfig = pressSpring) {
  value.value = withSpring(to, config);
}

export function bumpSpringTo(value: SharedValue<number>) {
  value.value = withSequence(withSpring(1.16, bumpSpring), withSpring(1, bumpSpring));
}
