import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/constants/theme';
import type { IconName } from '@/types/ui';

export interface IconButtonProps {
  name: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: number;
  variant?: 'surface' | 'ghost' | 'accent' | 'inverse';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const backgrounds = {
  surface: colors.surface,
  ghost: colors.transparent,
  accent: colors.accentSoft,
  inverse: colors.transparent,
} as const;

const iconColors = {
  surface: colors.text,
  ghost: colors.textSecondary,
  accent: colors.accent,
  inverse: colors.textInverse,
} as const;

export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  size = 44,
  variant = 'surface',
  disabled = false,
  style,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          backgroundColor: backgrounds[variant],
          borderColor: variant === 'surface' ? colors.border : colors.transparent,
          opacity: pressed || disabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      <Ionicons name={name} size={Math.round(size * 0.45)} color={iconColors[variant]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
