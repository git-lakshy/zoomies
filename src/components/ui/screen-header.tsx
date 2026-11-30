import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, spacing } from '@/constants/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

export interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  tone?: 'plain' | 'brand';
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({
  title,
  subtitle,
  right,
  showBack = true,
  onBack,
  tone = 'plain',
  style,
}: ScreenHeaderProps) {
  const router = useRouter();
  const brand = tone === 'brand';

  return (
    <View style={[styles.row, brand ? styles.brand : null, style]}>
      {showBack ? (
        <View style={styles.side}>
          <IconButton
            name="chevron-back"
            variant={brand ? 'inverse' : 'ghost'}
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => router.back())}
          />
        </View>
      ) : null}
      <View style={styles.center}>
        {title ? (
          <Text variant="h3" color={brand ? 'inverse' : 'primary'} numberOfLines={1}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text variant="caption" color={brand ? 'inverse' : 'muted'} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={[styles.side, styles.right]}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget + 12,
  },
  brand: {
    backgroundColor: colors.accent,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing[2],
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
    alignItems: 'flex-start',
  },
});
