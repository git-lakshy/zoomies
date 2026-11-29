import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import type { ActivityItem, ActivityKind } from '@/types/domain';
import type { IconName } from '@/types/ui';

const meta: Record<ActivityKind, { icon: IconName; color: string; background: string }> = {
  REQUEST: {
    icon: 'person-add-outline',
    color: colors.accent,
    background: colors.accentSoft,
  },
  MATCH: {
    icon: 'sparkles-outline',
    color: colors.info,
    background: colors.infoSoft,
  },
  MESSAGE: {
    icon: 'chatbubble-ellipses-outline',
    color: colors.accent,
    background: colors.accentSoft,
  },
  REMINDER: {
    icon: 'alarm-outline',
    color: colors.success,
    background: colors.successSoft,
  },
  LISTING: {
    icon: 'car-outline',
    color: colors.textSecondary,
    background: colors.neutralSoft,
  },
};

export interface ActivityRowProps {
  item: ActivityItem;
}

export function ActivityRow({ item }: ActivityRowProps) {
  const tone = meta[item.kind];

  return (
    <View style={styles.row}>
      <View style={[styles.iconWell, { backgroundColor: tone.background }]}>
        <Ionicons name={tone.icon} size={18} color={tone.color} />
      </View>
      <View style={styles.copy}>
        <Text variant="label" numberOfLines={1}>
          {item.title}
        </Text>
        <Text variant="caption" color="secondary" numberOfLines={2} style={styles.detail}>
          {item.detail}
        </Text>
      </View>
      <View style={styles.trailing}>
        <Text variant="caption" color="muted">
          {timeAgo(item.createdAt)}
        </Text>
        {item.unread ? <View style={styles.unreadDot} /> : null}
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
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  detail: {
    marginTop: 1,
  },
  trailing: {
    alignItems: 'flex-end',
    gap: spacing[1] + 2,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
