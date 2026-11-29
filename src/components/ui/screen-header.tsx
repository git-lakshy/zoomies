import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { layout } from '@/constants/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

export interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  showBack = true,
  onBack,
  style,
}: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View style={[styles.row, style]}>
      <View style={styles.side}>
        {showBack ? (
          <IconButton
            name="chevron-back"
            variant="ghost"
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => router.back())}
          />
        ) : null}
      </View>
      <View style={styles.center}>
        {title ? (
          <Text variant="h3" align="center" numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text variant="caption" color="muted" align="center" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget + 12,
  },
  side: {
    width: layout.minTouchTarget,
    alignItems: 'flex-start',
  },
  right: {
    alignItems: 'flex-end',
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
});
