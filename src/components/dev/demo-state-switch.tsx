import { StyleSheet, View } from 'react-native';

import { Chip, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';

export type DemoState = 'ready' | 'loading' | 'empty' | 'offline';

const options: { value: DemoState; label: string }[] = [
  { value: 'ready', label: 'Ready' },
  { value: 'loading', label: 'Loading' },
  { value: 'empty', label: 'Empty' },
  { value: 'offline', label: 'Offline' },
];

export interface DemoStateSwitchProps {
  value: DemoState;
  onChange: (value: DemoState) => void;
}

/**
 * Development-only control for reviewing loading, empty and offline states
 * without a backend. Never shown in production builds.
 */
export function DemoStateSwitch({ value, onChange }: DemoStateSwitchProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="overline" color="muted">
          Dev · screen states
        </Text>
        <Text variant="caption" color="muted">
          Mock only
        </Text>
      </View>
      <View style={styles.row}>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing[3] + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    gap: spacing[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
