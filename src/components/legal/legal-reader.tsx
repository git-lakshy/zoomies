import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/layout/screen';
import { Vehicle } from '@/components/scene/vehicle';
import { Header, Text } from '@/components/ui';
import { LEGAL_DATE, type LegalPage } from '@/constants/legal';
import { colors, layout, radius, space } from '@/constants/theme';

const AUTO = 38;

/** A long page to read. The auto at the top drives across as you get through it. */
export function LegalReader({ page }: { page: LegalPage }) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const read = useSharedValue(0);
  const track = Math.max(0, width - AUTO);

  const onScroll = useAnimatedScrollHandler((event) => {
    const room = event.contentSize.height - event.layoutMeasurement.height;
    read.set(room > 0 ? Math.min(1, Math.max(0, event.contentOffset.y / room)) : 0);
  });
  const drive = useAnimatedStyle(() => ({ transform: [{ translateX: read.get() * track }] }));

  return (
    <Screen scroll={false} header={<Header title={page.title} />}>
      <View
        accessible={false}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.road}
      >
        <Animated.View style={drive}>
          <Vehicle name="auto" width={AUTO} />
        </Animated.View>
        <View style={styles.line} />
      </View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.huge }]}
      >
        <View style={styles.short}>
          <Text variant="heading" accessibilityRole="header">
            The short version
          </Text>
          {page.short.map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </View>
        {page.sections.map((section, index) => (
          <View key={section.title} style={styles.section}>
            <Text variant="heading" accessibilityRole="header">
              {index + 1}. {section.title}
            </Text>
            {section.body.map((line) => (
              <Text key={line} color="soft">
                {line}
              </Text>
            ))}
          </View>
        ))}
        <Text variant="tiny" color="muted">
          Last changed on {LEGAL_DATE}
        </Text>
      </Animated.ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  road: { marginHorizontal: layout.gutter, minHeight: 34, justifyContent: 'flex-end' },
  line: { height: 4, borderRadius: 2, backgroundColor: colors.ink },
  content: { gap: space.xxl, paddingHorizontal: layout.gutter, paddingTop: space.xl },
  short: {
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.taxiSoft,
  },
  section: { gap: space.sm },
});
