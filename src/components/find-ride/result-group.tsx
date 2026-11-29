import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { IconName, Tone } from '@/types/ui';

const tonePalette: Record<'accent' | 'info', { foreground: string; background: string }> = {
  accent: { foreground: colors.accent, background: colors.accentSoft },
  info: { foreground: colors.info, background: colors.infoSoft },
};

export interface ResultGroupProps {
  title: string;
  subtitle: string;
  icon: IconName;
  tone: 'accent' | 'info';
  count: number;
  emptyMessage: string;
  /** Dashed rail for unconfirmed suggestions (shared-cab groups). */
  dashed?: boolean;
  children?: ReactNode;
}

/**
 * One visually distinct result group. Offers use the orange rail, LOOKING
 * groups use the blue rail, and suggestion groups use a dashed blue rail.
 */
export function ResultGroup({
  title,
  subtitle,
  icon,
  tone,
  count,
  emptyMessage,
  dashed = false,
  children,
}: ResultGroupProps) {
  const palette = tonePalette[tone];
  const badgeTone: Tone = tone;

  return (
    <View
      style={[
        styles.container,
        { borderLeftColor: palette.foreground },
        dashed ? styles.dashed : null,
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.iconWell, { backgroundColor: palette.background }]}>
          <Ionicons name={icon} size={18} color={palette.foreground} />
        </View>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <Text variant="h3" numberOfLines={2} style={styles.title}>
              {title}
            </Text>
            <Badge label={String(count)} tone={badgeTone} />
          </View>
          <Text variant="caption" color="muted" style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
      </View>

      {count === 0 ? (
        <View style={[styles.empty, dashed ? styles.emptyDashed : null]}>
          <Ionicons name="search-outline" size={15} color={colors.textMuted} />
          <Text variant="bodySm" color="muted" style={styles.emptyText}>
            {emptyMessage}
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderLeftWidth: 2,
    paddingLeft: spacing[3],
    gap: spacing[3],
  },
  dashed: {
    borderStyle: 'dashed',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  iconWell: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  title: {
    flexShrink: 1,
  },
  subtitle: {
    marginTop: 2,
  },
  stack: {
    gap: spacing[3],
  },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
  },
  emptyDashed: {
    borderStyle: 'dashed',
  },
  emptyText: {
    flex: 1,
  },
});
