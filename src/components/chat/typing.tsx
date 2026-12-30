import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';

import { Avatar } from '@/components/ui';
import { colors, space } from '@/constants/theme';
import { firstName } from '@/lib/format';

const hop = {
  animationName: {
    '0%': { transform: [{ translateY: 0 }] },
    '30%': { transform: [{ translateY: -4 }] },
    '60%': { transform: [{ translateY: 0 }] },
    '100%': { transform: [{ translateY: 0 }] },
  },
  animationDuration: 1000,
  animationIterationCount: 'infinite',
} as const;

/** Three dots while someone else is writing. */
export function Typing({ name }: { name: string }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      entering={FadeIn.duration(140)}
      exiting={FadeOut.duration(120)}
      accessible
      accessibilityLabel={`${firstName(name)} is writing`}
      accessibilityLiveRegion="polite"
      style={styles.row}
    >
      <Avatar name={name} size={30} />
      <View style={styles.bubble}>
        {[0, 1, 2].map((dot) => (
          <Animated.View
            key={dot}
            style={[styles.dot, still ? null : { ...hop, animationDelay: dot * 140 }]}
          />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, marginTop: space.md },
  bubble: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    backgroundColor: colors.card,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.field },
});
