import type { ReactNode } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import { colors, radius, space } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Tap } from './tap';
import { Text } from './text';

/** White block that holds related rows. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title ? (
        <Text variant="label" color="soft" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      ) : null}
      <View style={styles.group}>{children}</View>
    </View>
  );
}

export function Row({
  icon,
  label,
  detail,
  danger = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap accessibilityLabel={label} onPress={onPress} depth={0.985} style={styles.row}>
      <Icon name={icon} size={21} color={danger ? colors.stop : colors.ink} />
      <View style={styles.copy}>
        <Text variant="strong" color={danger ? 'stop' : 'ink'}>
          {label}
        </Text>
        {detail ? (
          <Text variant="tiny" color="muted">
            {detail}
          </Text>
        ) : null}
      </View>
      {danger ? null : <Icon name="chevron-forward" size={18} color={colors.inkMuted} />}
    </Tap>
  );
}

export function SwitchRow({
  icon,
  label,
  detail,
  value,
  onChange,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={21} />
      <View style={styles.copy}>
        <Text variant="strong">{label}</Text>
        <Text variant="tiny" color="muted">
          {detail}
        </Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: '#C9CED8', true: colors.ink }}
        thumbColor={value ? colors.taxi : colors.white}
        ios_backgroundColor="#C9CED8"
        {...(Platform.OS === 'web' ? { activeThumbColor: colors.taxi } : null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  title: { paddingHorizontal: 4 },
  group: { borderRadius: radius.lg, backgroundColor: colors.card, paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 58,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  copy: { flex: 1, gap: 1 },
});
