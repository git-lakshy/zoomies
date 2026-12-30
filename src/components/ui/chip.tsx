import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { colors, layout, radius, space } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Tap } from './tap';
import { Text } from './text';

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  quiet = false,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** For chips that sit on a white card instead of the page. */
  quiet?: boolean;
}) {
  const ink = selected ? colors.white : colors.ink;
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={[
        styles.chip,
        { backgroundColor: selected ? colors.ink : quiet ? colors.well : colors.card },
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={ink} /> : null}
      <Text variant="label" numberOfLines={1} style={{ color: ink }}>
        {label}
      </Text>
    </Tap>
  );
}

/** One line of chips that scrolls sideways, edge to edge. */
export function ChipRow({
  children,
  inset = layout.gutter,
}: {
  children: ReactNode;
  inset?: number;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -inset, flexGrow: 0 }}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
    >
      {children}
    </ScrollView>
  );
}

export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={styles.wrap}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  row: { gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
