import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/constants/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

/** A big number with minus and plus. */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 6,
  step = 1,
  prefix = '',
  noun,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  /** What is being counted, for screen readers. */
  noun: string;
}) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={noun}
      accessibilityValue={{ text: `${prefix}${value}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        set(value + (event.nativeEvent.actionName === 'increment' ? step : -step))
      }
      style={styles.row}
    >
      <IconButton
        name="remove"
        label={`Less ${noun}`}
        fill={colors.well}
        disabled={value <= min}
        onPress={() => set(value - step)}
      />
      <Text variant="title" align="center" style={styles.value}>
        {prefix}
        {value}
      </Text>
      <IconButton
        name="add"
        label={`More ${noun}`}
        fill={colors.well}
        disabled={value >= max}
        onPress={() => set(value + step)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  value: { minWidth: 92, fontVariant: ['tabular-nums'] },
});
