import { StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { Text } from './text';

export interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

/** Labelled switch row with a supporting line. Used for flexible dates. */
export function ToggleRow({
  label,
  description,
  value,
  onValueChange,
  style,
}: ToggleRowProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.copy}>
        <Text variant="label">{label}</Text>
        {description ? (
          <Text variant="caption" color="muted" style={styles.description}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.border, true: colors.accentSoft }}
        thumbColor={value ? colors.accent : colors.textMuted}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    minHeight: 56,
    paddingHorizontal: spacing[3] + 2,
    paddingVertical: spacing[2],
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  copy: {
    flex: 1,
  },
  description: {
    marginTop: 2,
  },
});
