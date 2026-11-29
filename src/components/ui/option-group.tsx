import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing } from '@/constants/theme';
import type { IconName } from '@/types/ui';

import { Chip } from './chip';
import { Text } from './text';

export interface OptionGroupOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

export interface OptionGroupProps<T extends string> {
  label?: string;
  hint?: string;
  options: readonly OptionGroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
  error?: string;
  style?: StyleProp<ViewStyle>;
}

/** Label + wrapping row of selectable chips. Used by search and filter forms. */
export function OptionGroup<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
  error,
  style,
}: OptionGroupProps<T>) {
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

      <View style={styles.options}>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            icon={option.icon}
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>

      {error ? (
        <Text variant="caption" color="danger" style={styles.error}>
          {error}
        </Text>
      ) : null}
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
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  error: {
    marginTop: spacing[1],
  },
});
