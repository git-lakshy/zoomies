const chain = () => {
  const step = {
    duration: () => step,
    delay: () => step,
    springify: () => step,
    damping: () => step,
    stiffness: () => step,
  };
  return step;
};

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (component) => component,
    },
    useSharedValue: (value) => ({ value }),
    useAnimatedStyle: (style) => style(),
    useReducedMotion: () => false,
    withSpring: (value) => value,
    withTiming: (value) => value,
    withRepeat: (value) => value,
    withSequence: (...values) => values[0],
    Easing: { linear: (value) => value, inOut: (value) => value, quad: (value) => value },
    FadeInDown: chain(),
    FadeInRight: chain(),
    FadeOutLeft: chain(),
  };
});
