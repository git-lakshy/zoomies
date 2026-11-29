import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '@/constants/theme';

import { Text } from './text';

export interface LoadingStateProps {
  label?: string;
  /** Fills the parent container instead of sizing to content. */
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LoadingState({ label, fill = false, style }: LoadingStateProps) {
  return (
    <View style={[styles.container, fill ? styles.fill : null, style]}>
      <ActivityIndicator size="small" color={colors.accent} />
      {label ? (
        <Text variant="bodySm" color="secondary" style={styles.label}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
    gap: spacing[3],
  },
  fill: {
    flex: 1,
  },
  label: {
    textAlign: 'center',
  },
});
