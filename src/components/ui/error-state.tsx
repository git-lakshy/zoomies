import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { IconName } from '@/types/ui';

import { Button } from './button';
import { Text } from './text';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  icon?: IconName;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this right now. Check your connection and try again.',
  icon = 'cloud-offline-outline',
  retryLabel = 'Try again',
  onRetry,
  style,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconWell}>
        <Ionicons name={icon} size={26} color={colors.danger} />
      </View>
      <Text variant="h3" align="center">
        {title}
      </Text>
      <Text variant="bodySm" color="secondary" align="center" style={styles.message}>
        {message}
      </Text>
      {onRetry ? (
        <Button
          label={retryLabel}
          onPress={onRetry}
          variant="secondary"
          size="sm"
          fullWidth={false}
          icon={<Ionicons name="refresh" size={15} color={colors.text} />}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[4],
  },
  iconWell: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  message: {
    marginTop: spacing[2],
    maxWidth: 300,
  },
  action: {
    marginTop: spacing[5],
  },
});
