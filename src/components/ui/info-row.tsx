import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { IconName, Tone } from '@/types/ui';

import { Text, type TextColor } from './text';

const tonePalette: Record<Tone, { foreground: string; background: string }> = {
  accent: { foreground: colors.accent, background: colors.accentSoft },
  success: { foreground: colors.success, background: colors.successSoft },
  danger: { foreground: colors.danger, background: colors.dangerSoft },
  info: { foreground: colors.info, background: colors.infoSoft },
  warning: { foreground: colors.accent, background: colors.accentSoft },
  neutral: { foreground: colors.textSecondary, background: colors.neutralSoft },
};

function textColorFor(tone: Tone): TextColor {
  switch (tone) {
    case 'accent':
    case 'warning':
      return 'accent';
    case 'success':
      return 'success';
    case 'danger':
      return 'danger';
    case 'info':
    case 'neutral':
    default:
      return 'primary';
  }
}

export interface InfoRowProps {
  icon: IconName;
  label: string;
  value: string;
  tone?: Tone;
  /** Highlight the value (seats, contribution) instead of using primary text. */
  emphasize?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Icon well + label/value pair used on detail and summary screens. */
export function InfoRow({
  icon,
  label,
  value,
  tone = 'neutral',
  emphasize = false,
  style,
}: InfoRowProps) {
  const palette = tonePalette[tone];

  return (
    <View style={[styles.row, style]}>
      <View style={[styles.iconWell, { backgroundColor: palette.background }]}>
        <Ionicons name={icon} size={17} color={palette.foreground} />
      </View>
      <View style={styles.copy}>
        <Text variant="caption" color="muted">
          {label}
        </Text>
        <Text
          variant="bodyStrong"
          color={emphasize ? textColorFor(tone) : 'primary'}
          style={styles.value}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    paddingVertical: spacing[3],
  },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  value: {
    marginTop: 1,
  },
});
