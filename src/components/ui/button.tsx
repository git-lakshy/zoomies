import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, space } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Tap } from './tap';
import { Text } from './text';

/**
 * `main` is the one strongest action on a screen. `soft` is everything beside it.
 * `ink` is for actions that sit on yellow or on the sky.
 */
export type ButtonKind = 'main' | 'soft' | 'ink' | 'plain' | 'danger';

const looks: Record<ButtonKind, { fill: string; text: string }> = {
  main: { fill: colors.taxi, text: colors.ink },
  soft: { fill: colors.well, text: colors.ink },
  ink: { fill: colors.ink, text: colors.white },
  plain: { fill: 'transparent', text: colors.ink },
  danger: { fill: colors.stopSoft, text: colors.stop },
};

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  size?: 'lg' | 'md' | 'sm';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  /** Stretch to share a row with its neighbours. */
  grow?: boolean;
  /** On a grey page a soft button needs a white face. */
  onPage?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const heights = { lg: 56, md: 48, sm: 40 };

export function Button({
  label,
  onPress,
  kind = 'main',
  size = 'lg',
  icon,
  busy = false,
  disabled = false,
  grow = false,
  onPage = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const look = looks[kind];
  const off = disabled || busy;
  return (
    <Tap
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      hitSlop={size === 'sm' ? 6 : 0}
      style={[
        styles.base,
        {
          minHeight: heights[size],
          paddingHorizontal: size === 'sm' ? space.lg : space.xl,
          borderRadius: size === 'sm' ? radius.sm + 2 : radius.md + 2,
          backgroundColor: kind === 'soft' && onPage ? colors.card : look.fill,
        },
        grow ? styles.grow : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={look.text} />
      ) : icon ? (
        <Icon name={icon} size={size === 'sm' ? 17 : 20} color={look.text} />
      ) : null}
      <Text
        variant={size === 'sm' ? 'label' : 'strong'}
        numberOfLines={1}
        style={{ color: look.text, flexShrink: 1 }}
      >
        {label}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  grow: { flex: 1 },
  disabled: { opacity: 0.45 },
});
