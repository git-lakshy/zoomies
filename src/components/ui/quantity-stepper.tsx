import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, opacity, radius, spacing } from '@/constants/theme';

import { Text } from './text';

export interface QuantityStepperProps {
  label?: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Singular noun, e.g. "traveller". Plural is added automatically. */
  unit?: string;
  style?: StyleProp<ViewStyle>;
}

/** Minus / value / plus control for small counts (travellers, seats). */
export function QuantityStepper({
  label,
  hint,
  value,
  onChange,
  min = 1,
  max = 6,
  unit = 'traveller',
  style,
}: QuantityStepperProps) {
  const decreaseDisabled = value <= min;
  const increaseDisabled = value >= max;
  const unitLabel = value === 1 ? unit : `${unit}s`;

  return (
    <View style={[styles.container, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="label" color="secondary">
            {label}
          </Text>
          {hint ? (
            <Text variant="caption" color="muted" numberOfLines={1} style={styles.hint}>
              {hint}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.control}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove one ${unit}`}
          accessibilityState={{ disabled: decreaseDisabled }}
          disabled={decreaseDisabled}
          onPress={() => onChange(Math.max(min, value - 1))}
          style={({ pressed }) => [
            styles.button,
            {
              opacity: decreaseDisabled ? opacity.disabled : pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons name="remove" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.value}>
          <Text variant="h3" align="center">
            {value}
          </Text>
          <Text variant="caption" color="muted" align="center" numberOfLines={1}>
            {unitLabel}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add one ${unit}`}
          accessibilityState={{ disabled: increaseDisabled }}
          disabled={increaseDisabled}
          onPress={() => onChange(Math.min(max, value + 1))}
          style={({ pressed }) => [
            styles.button,
            {
              opacity: increaseDisabled ? opacity.disabled : pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons name="add" size={20} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing[2],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  hint: {
    flexShrink: 1,
    textAlign: 'right',
  },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: spacing[1],
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  value: {
    flex: 1,
    alignItems: 'center',
  },
});
