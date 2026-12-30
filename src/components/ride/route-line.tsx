import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { colors, space } from '@/constants/theme';

/** Start, dotted road, destination: the same drawing as the logo. */
export function RouteLine({
  from,
  to,
  pickup,
  toNote,
}: {
  from: string;
  to: string;
  pickup?: string | null;
  toNote?: string;
}) {
  return (
    <View accessible accessibilityLabel={`From ${from} to ${to}`} style={styles.route}>
      <View style={styles.rail}>
        <View style={styles.start} />
        <View style={styles.dots}>
          {Array.from({ length: 5 }, (_, index) => (
            <View key={index} style={styles.dot} />
          ))}
        </View>
        <View style={styles.end}>
          <View style={styles.endCore} />
        </View>
      </View>
      <View style={styles.places}>
        <View>
          <Text variant="strong">{from}</Text>
          <Text variant="small" color="soft">
            {pickup ? `Pickup: ${pickup}` : 'Pickup spot to be agreed in the chat'}
          </Text>
        </View>
        <View>
          <Text variant="place">{to}</Text>
          {toNote ? (
            <Text variant="small" color="soft">
              {toNote}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  route: { flexDirection: 'row', gap: space.md },
  rail: { width: 18, alignItems: 'center', paddingVertical: 4 },
  start: { width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: colors.ink },
  dots: { flex: 1, justifyContent: 'space-evenly', minHeight: 44 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.field },
  end: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginBottom: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  endCore: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.taxi },
  places: { flex: 1, gap: space.lg },
});
