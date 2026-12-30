import { useRouter, type Tabs } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAlerts } from '@/components/alerts/alerts-provider';
import { Icon, Tap, Text, type IconName } from '@/components/ui';
import { colors, layout, space } from '@/constants/theme';

import { PostSheet } from './post-sheet';

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabs: Record<string, { label: string; icon: IconName; on: IconName }> = {
  home: { label: 'Home', icon: 'home-outline', on: 'home' },
  board: { label: 'Board', icon: 'albums-outline', on: 'albums' },
  rides: { label: 'My rides', icon: 'car-sport-outline', on: 'car-sport' },
  chats: { label: 'Chats', icon: 'chatbubbles-outline', on: 'chatbubbles' },
};

/** Four places to go, with posting a ride in the middle. */
export function TabBar({ state, emitter, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const { messages } = useAlerts();
  const [posting, setPosting] = useState(false);
  const router = useRouter();

  const item = (name: string) => {
    const tab = tabs[name];
    const index = state.routes.findIndex((route) => route.name === name);
    const route = state.routes[index];
    if (!tab || !route) return null;
    const on = state.index === index;
    const waiting = name === 'chats' ? messages : 0;
    return (
      <Tap
        key={name}
        accessibilityRole="tab"
        accessibilityLabel={waiting ? `${tab.label}, ${waiting} unread` : tab.label}
        accessibilityState={{ selected: on }}
        depth={0.92}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!on && !event.defaultPrevented) navigateToTab(route.key);
        }}
        style={styles.tab}
      >
        <View>
          <Icon name={on ? tab.on : tab.icon} size={24} color={on ? colors.ink : colors.inkMuted} />
          {waiting ? (
            <View style={styles.badge}>
              <Text variant="tiny" color="white" maxFontSizeMultiplier={1} style={styles.badgeText}>
                {waiting > 9 ? '9+' : waiting}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          variant="tiny"
          color={on ? 'ink' : 'muted'}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          {tab.label}
        </Text>
      </Tap>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
      <View style={styles.row}>
        {item('home')}
        {item('board')}
        <View style={styles.tab}>
          <Tap
            accessibilityLabel="Post a ride"
            depth={0.9}
            onPress={() => setPosting(true)}
            style={styles.post}
          >
            <Icon name="add" size={30} />
          </Tap>
        </View>
        {item('rides')}
        {item('chats')}
      </View>
      <PostSheet
        visible={posting}
        onClose={() => setPosting(false)}
        onPick={(href) => {
          setPosting(false);
          router.push(href);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 6,
  },
  row: { flexDirection: 'row', width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2 },
  post: {
    width: 54,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.taxi,
  },
  badge: {
    position: 'absolute',
    top: -5,
    left: 14,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.stop,
  },
  badgeText: { fontSize: 11, lineHeight: 14 },
});
