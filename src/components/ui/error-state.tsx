import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing } from '@/constants/theme';

import { Button } from './button';
import { Text } from './text';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  icon?: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  title = 'Could not load this',
  message = 'Check your connection and try again.',
  retryLabel = 'Try again',
  onRetry,
  style,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, style]}>
      <Text variant="h3">{title}</Text>
      <Text variant="bodySm" color="secondary" style={styles.message}>
        {message}
      </Text>
      {onRetry ? (
        <Button
          label={retryLabel}
          onPress={onRetry}
          variant="secondary"
          size="sm"
          fullWidth={false}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    paddingVertical: spacing[6],
    paddingHorizontal: spacing[1],
    gap: spacing[2],
  },
  message: {
    maxWidth: 320,
  },
  action: {
    marginTop: spacing[2],
  },
});
