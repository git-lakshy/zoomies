import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { colors, radius, shadows, spacing } from '@/constants/theme';

export interface CardProps extends Omit<ViewProps, 'style'> {
  children: ReactNode;
  onPress?: () => void;
  padded?: boolean;
  /** Accent adds an orange hairline — use for selected / highlighted cards. */
  tone?: 'default' | 'accent';
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  onPress,
  padded = true,
  tone = 'default',
  style,
  ...rest
}: CardProps) {
  const baseStyle: StyleProp<ViewStyle> = [
    styles.base,
    padded ? styles.padded : null,
    tone === 'accent' ? { borderColor: colors.accent } : null,
    style,
  ];

  if (!onPress) {
    return (
      <View {...rest} style={baseStyle}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [baseStyle, pressed ? { opacity: 0.85 } : null]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  padded: {
    padding: spacing[4],
  },
});
