import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, radius } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Tap } from './tap';

export function IconButton({
  name,
  label,
  onPress,
  fill = 'transparent',
  color = colors.ink,
  marked = false,
  disabled = false,
  style,
}: {
  name: IconName;
  label: string;
  onPress?: () => void;
  fill?: string;
  color?: string;
  /** Something new is waiting behind this button. */
  marked?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      depth={0.9}
      style={[styles.base, { backgroundColor: fill, opacity: disabled ? 0.4 : 1 }, style]}
    >
      <Icon name={name} size={23} color={color} />
      {marked ? <View style={styles.mark} /> : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.touch,
    height: layout.touch,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: colors.stop,
  },
});
