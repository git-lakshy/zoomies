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
    <View style={[fill ? styles.fill : styles.row, style]}>
      <ActivityIndicator size="small" color={colors.accent} />
      {label ? (
        <Text variant="bodySm" color="secondary">
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[4],
  },
  fill: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: spacing[3],
    padding: spacing[5],
  },
});
