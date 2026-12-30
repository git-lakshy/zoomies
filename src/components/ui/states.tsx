import { StyleSheet, View } from 'react-native';

import { Vehicle } from '@/components/scene/vehicle';
import type { VehicleName } from '@/components/scene/art';
import { colors, radius, space } from '@/constants/theme';

import { Button } from './button';
import { Icon } from './icon';
import { Text } from './text';

/** Nothing here yet: what belongs here, and the one thing that fills it. */
export function Empty({
  vehicle = 'auto',
  title,
  message,
  action,
  onAction,
  second,
  onSecond,
}: {
  vehicle?: VehicleName;
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
  second?: string;
  onSecond?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.kerbside}>
        <Vehicle name={vehicle} width={vehicle === 'waver' ? 36 : vehicle === 'bus' ? 116 : 82} />
        <View style={styles.road} />
      </View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      <Text variant="small" color="soft" align="center" style={styles.message}>
        {message}
      </Text>
      {action ? <Button label={action} size="md" onPress={onAction} style={styles.action} /> : null}
      {second ? <Button label={second} kind="plain" size="md" onPress={onSecond} /> : null}
    </View>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.error}>
      <Icon name="alert-circle" size={20} color={colors.stop} />
      <Text variant="small" color="stop" style={styles.errorText}>
        {message}
      </Text>
      {onRetry ? <Button label="Try again" kind="danger" size="sm" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xxl,
    paddingHorizontal: space.xl,
  },
  kerbside: { alignItems: 'center', marginBottom: space.sm },
  road: { width: 148, height: 4, borderRadius: 2, backgroundColor: colors.ink },
  message: { maxWidth: 300 },
  action: { marginTop: space.sm },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.stopSoft,
  },
  errorText: { flex: 1 },
});
