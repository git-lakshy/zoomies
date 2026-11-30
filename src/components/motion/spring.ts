import { type SharedValue, withTiming } from 'react-native-reanimated';

import { duration } from '@/constants/theme';

export function moveTo(value: SharedValue<number>, to: number) {
  value.value = withTiming(to, { duration: duration.fast });
}

export function setMotion(value: SharedValue<number>, to: number) {
  value.value = to;
}

export function timeMotion(value: SharedValue<number>, to: number, ms: number) {
  value.value = withTiming(to, { duration: ms });
}
