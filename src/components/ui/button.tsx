import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { moveTo } from '@/components/motion/spring';
import { colors, layout, opacity, radius, spacing, typography } from '@/constants/theme';
import { tap } from '@/lib/haptics';

import { Text } from './text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink' | 'highlight';
export type ButtonSize = 'compact' | 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
  hitSlop?: number;
  selected?: boolean;
}

const heights: Record<ButtonSize, number> = {
  compact: spacing[8] + spacing[1],
  sm: layout.minTouchTarget,
  md: spacing[12],
  lg: spacing[12] + spacing[2],
};
const horizontalPadding: Record<ButtonSize, number> = {
  compact: spacing[3],
  sm: spacing[4],
  md: spacing[5],
  lg: spacing[6],
};

const variantStyles: Record<
  ButtonVariant,
  { background: string; pressed: string; border: string; text: string }
> = {
  primary: {
    background: colors.accent,
    pressed: colors.accentPressed,
    border: colors.accent,
    text: colors.textInverse,
  },
  secondary: {
    background: colors.transparent,
    pressed: colors.accentSoft,
    border: colors.accent,
    text: colors.accent,
  },
  highlight: {
    background: colors.yellow,
    pressed: colors.yellowPressed,
    border: colors.yellow,
    text: colors.text,
  },
  ghost: {
    background: colors.transparent,
    pressed: colors.surface,
    border: colors.transparent,
    text: colors.accent,
  },
  danger: {
    background: colors.transparent,
    pressed: colors.dangerSoft,
    border: colors.danger,
    text: colors.danger,
  },
  ink: {
    background: colors.text,
    pressed: colors.textSecondary,
    border: colors.text,
    text: colors.textInverse,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = true,
  style,
  accessibilityLabel,
  testID,
  hitSlop,
  selected = false,
}: ButtonProps) {
  const palette = variantStyles[variant];
  const tinted = selected && (variant === 'secondary' || variant === 'ghost');
  const yellowTint = selected && variant === 'highlight';
  const labelColor = yellowTint ? colors.yellowInk : tinted ? colors.accent : palette.text;
  const isInactive = disabled || loading;
  const labelStyle = size === 'md' || size === 'lg' ? typography.bodyStrong : typography.label;
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[animated, fullWidth ? styles.stretch : styles.hug, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isInactive, busy: loading, selected }}
        testID={testID}
        onPressIn={() => {
          if (!reduced && !isInactive) moveTo(scale, 0.97);
        }}
        onPressOut={() => {
          moveTo(scale, 1);
        }}
        onPress={
          isInactive
            ? undefined
            : () => {
                if (variant === 'primary' || variant === 'danger') {
                  tap();
                }
                onPress?.();
              }
        }
        disabled={isInactive}
        hitSlop={hitSlop}
        style={({ pressed }) => [
          styles.base,
          {
            minHeight: heights[size],
            paddingVertical: spacing[2],
            paddingHorizontal: horizontalPadding[size],
            backgroundColor: pressed
              ? palette.pressed
              : yellowTint
                ? colors.yellowSoft
                : tinted
                  ? colors.accentSoft
                  : palette.background,
            borderColor: yellowTint ? colors.yellowInk : tinted ? colors.accent : palette.border,
            opacity: disabled && !loading ? opacity.disabled : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={labelColor} />
        ) : icon && iconPosition === 'left' ? (
          <View style={styles.iconLeft}>{icon}</View>
        ) : null}
        <Text style={[labelStyle, { color: labelColor }]} numberOfLines={2}>
          {label}
        </Text>
        {!loading && icon && iconPosition === 'right' ? (
          <View style={styles.iconRight}>{icon}</View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stretch: {
    alignSelf: 'stretch',
  },
  hug: {
    alignSelf: 'flex-start',
  },
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing[2],
  },
  iconLeft: {
    marginRight: spacing[1],
  },
  iconRight: {
    marginLeft: spacing[1],
  },
});
