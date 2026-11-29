import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { colors, opacity, radius, spacing } from '@/constants/theme';
import type { IconName } from '@/types/ui';

export interface QuickActionCardProps {
  title: string;
  subtitle: string;
  icon: IconName;
  tone: 'accent' | 'info';
  onPress?: () => void;
  disabled?: boolean;
}

/** One of the two primary Home actions: find a ride, or offer a ride. */
export function QuickActionCard({
  title,
  subtitle,
  icon,
  tone,
  onPress,
  disabled = false,
}: QuickActionCardProps) {
  const tint = tone === 'accent' ? colors.accentSoft : colors.infoSoft;
  const foreground = tone === 'accent' ? colors.accent : colors.info;

  return (
    <Card
      onPress={disabled ? undefined : onPress}
      accessibilityLabel={title}
      style={[
        styles.card,
        { backgroundColor: tint, borderColor: foreground },
        disabled ? { opacity: opacity.disabled } : null,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWell, { backgroundColor: colors.background }]}>
          <Ionicons name={icon} size={22} color={foreground} />
        </View>
        <Ionicons name="arrow-forward" size={18} color={foreground} />
      </View>
      <View>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" color="secondary" numberOfLines={2} style={styles.subtitle}>
          {subtitle}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 136,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  iconWell: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    marginTop: spacing[1],
  },
});
