/* global jest */
// Animations are not under test: every one of them settles at once.
jest.mock('react-native-reanimated', () => {
  const { Image, ScrollView, View } = require('react-native');
  const builder = new Proxy({}, { get: (_, key) => (key === 'build' ? undefined : () => builder) });
  const shared = (initial) => {
    let value = initial;
    return { get: () => value, set: (next) => (value = next), value };
  };
  return {
    __esModule: true,
    default: { View, ScrollView, Image, createAnimatedComponent: (component) => component },
    Easing: { bezier: () => (t) => t, in: (f) => f, out: (f) => f, quad: (t) => t },
    FadeIn: builder,
    FadeInDown: builder,
    FadeOut: builder,
    SlideInLeft: builder,
    SlideInUp: builder,
    SlideOutUp: builder,
    ZoomIn: builder,
    interpolate: (_value, _input, output) => output[0],
    interpolateColor: (_value, _input, output) => output[0],
    useAnimatedStyle: (style) => style(),
    useFrameCallback: () => ({ setActive: () => undefined, isActive: false }),
    useReducedMotion: () => false,
    useSharedValue: shared,
    withTiming: (value) => value,
  };
});

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
