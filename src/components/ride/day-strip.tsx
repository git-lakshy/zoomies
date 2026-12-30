import { ScrollView, StyleSheet } from 'react-native';

import { Tap, Text } from '@/components/ui';
import { colors, layout, radius, space } from '@/constants/theme';
import { dateOnlyFromOffset, parseDateOnly, shortDate } from '@/lib/format';

/** The next three weeks, one tap each. */
export function DayStrip({
  value,
  onChange,
  inset = layout.gutter,
}: {
  value: string;
  onChange: (date: string) => void;
  inset?: number;
}) {
  const days = Array.from({ length: 21 }, (_, index) => dateOnlyFromOffset(index));
  const start = Math.max(0, days.indexOf(value));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentOffset={{ x: Math.max(0, start - 2) * 62, y: 0 }}
      style={{ marginHorizontal: -inset, flexGrow: 0 }}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
    >
      {days.map((day, index) => {
        const on = day === value;
        const label = index === 0 ? 'Today' : shortDate(day).slice(0, 3);
        return (
          <Tap
            key={day}
            accessibilityLabel={index === 0 ? 'Today' : shortDate(day)}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(day)}
            style={[styles.day, on ? styles.on : null]}
          >
            <Text variant="tiny" color={on ? 'white' : 'soft'}>
              {label}
            </Text>
            <Text variant="heading" color={on ? 'white' : 'ink'}>
              {parseDateOnly(day).getDate()}
            </Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm },
  day: {
    width: 54,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md + 2,
    backgroundColor: colors.card,
  },
  on: { backgroundColor: colors.ink },
});
