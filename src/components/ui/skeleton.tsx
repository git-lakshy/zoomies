import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { colors, radius, space } from '@/constants/theme';

const pulse = {
  animationName: { '0%': { opacity: 1 }, '50%': { opacity: 0.5 }, '100%': { opacity: 1 } },
  animationDuration: 1300,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
} as const;

function Bone({
  width,
  height,
  round = 6,
}: {
  width: DimensionValue;
  height: number;
  round?: number;
}) {
  return <View style={{ width, height, borderRadius: round, backgroundColor: colors.line }} />;
}

/** Ride cards before they arrive. One opacity pulse drives the whole block. */
export function RideSkeleton({ count = 3 }: { count?: number }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      accessible
      accessibilityLabel="Loading rides"
      style={[styles.list, still ? null : pulse]}
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.card}>
          <View style={styles.tile} />
          <View style={styles.copy}>
            <Bone width="76%" height={20} />
            <Bone width="48%" height={14} />
            <View style={styles.seats}>
              {[0, 1, 2].map((seat) => (
                <Bone key={seat} width={20} height={20} round={6} />
              ))}
            </View>
            <View style={styles.person}>
              <Bone width={28} height={28} round={14} />
              <Bone width="44%" height={14} />
            </View>
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

/** Rows with a round picture: chats, people, alerts. */
export function RowSkeleton({ count = 5 }: { count?: number }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      accessible
      accessibilityLabel="Loading"
      style={[styles.list, still ? null : pulse]}
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <Bone width={50} height={50} round={16} />
          <View style={styles.rowCopy}>
            <Bone width="62%" height={16} />
            <Bone width="86%" height={13} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  card: {
    flexDirection: 'row',
    minHeight: 168,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  tile: { width: 98, backgroundColor: colors.line },
  copy: { flex: 1, gap: space.md, padding: space.lg },
  seats: { flexDirection: 'row', gap: 6 },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 'auto' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  rowCopy: { flex: 1, gap: space.sm },
});
