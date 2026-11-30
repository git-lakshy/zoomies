import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { IconName, Tone } from '@/types/ui';

import { Text } from './text';

const toneStyles: Record<Tone, { background: string; foreground: string }> = {
  accent: { background: colors.accentSoft, foreground: colors.accent },
  success: { background: colors.successSoft, foreground: colors.success },
  danger: { background: colors.dangerSoft, foreground: colors.danger },
  info: { background: colors.infoSoft, foreground: colors.info },
  warning: { background: colors.warningSoft, foreground: colors.warning },
  neutral: { background: colors.neutralSoft, foreground: colors.textSecondary },
};

export interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: IconName;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = 'neutral', icon, size = 'sm', style }: BadgeProps) {
  const palette = toneStyles[tone];
  const compact = size === 'sm';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: palette.background,
          height: compact ? 24 : 28,
          paddingHorizontal: compact ? spacing[2] : spacing[2] + 2,
        },
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={compact ? 12 : 14}
          color={palette.foreground}
          style={styles.icon}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.semibold,
          fontSize: compact ? 11.5 : 13,
          lineHeight: compact ? 15 : 17,
          color: palette.foreground,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.full,
  },
  icon: {
    marginRight: spacing[1],
  },
});
