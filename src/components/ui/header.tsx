import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, layout, space } from '@/constants/theme';

import { IconButton } from './icon-button';
import { Tag } from './tag';
import { Text } from './text';

/** Leave this screen, even when it was opened from a link and has nothing behind it. */
export function useLeave(): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}

/** Bar for screens you go back from. */
export function Header({
  title,
  detail,
  right,
  onBack,
  icon = 'arrow-back',
}: {
  title?: string;
  /** Second line, for who or when. */
  detail?: string;
  right?: ReactNode;
  onBack?: () => void;
  icon?: 'arrow-back' | 'close';
}) {
  const leave = useLeave();
  return (
    <View style={styles.bar}>
      <IconButton
        name={icon}
        label={icon === 'close' ? 'Close' : 'Go back'}
        onPress={onBack ?? leave}
      />
      <View style={styles.barTitle}>
        <Text variant={detail ? 'strong' : 'heading'} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text variant="tiny" color="muted" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Large title for the main tabs. */
export function TabHeader({
  title,
  sample = false,
  right,
}: {
  title: string;
  /** Marks the signed-out preview. */
  sample?: boolean;
  right?: ReactNode;
}) {
  return (
    <View style={styles.tab}>
      <View style={styles.tabTitle}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {sample ? (
          <View>
            <Tag label="Sample rides" tone="taxi" />
          </View>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 56,
    paddingHorizontal: space.xs,
    paddingRight: layout.gutter - 4,
    backgroundColor: colors.page,
  },
  barTitle: { flex: 1, minWidth: 0 },
  tabTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingLeft: layout.gutter,
    paddingRight: space.sm,
  },
});
