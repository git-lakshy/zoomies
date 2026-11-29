import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { bumpSpringTo } from '@/components/motion/spring';

import { useAuth } from '@/components/auth/auth-provider';
import { LoadingState } from '@/components/ui';
import { colors, layout, spacing, typography } from '@/constants/theme';
import { unreadMessageCount } from '@/data/mock';
import { subscribeNotifications, subscribeUnreadRefresh, unreadCounts } from '@/lib/rides';

function TabIcon({
  name,
  color,
  bump,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  bump?: number;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  useEffect(() => {
    if (reduced || bump == null || bump <= 0) return;
    bumpSpringTo(scale);
  }, [bump, reduced, scale]);

  return (
    <Animated.View style={animated}>
      <Ionicons name={name} size={22} color={color} />
    </Animated.View>
  );
}

export default function TabsLayout() {
  const { session, profile, isProfileLoading } = useAuth();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [messages, setMessages] = useState(0);
  const bottom = Math.max(insets.bottom, spacing[2]);
  const scale = Math.max(fontScale, 1);
  const labelLine = Math.round(typography.caption.lineHeight * scale);
  const bar = spacing[2] + 22 + spacing[1] + labelLine + spacing[3] + bottom;

  useEffect(() => {
    if (!session || !profile) return;
    let live = true;
    const pull = () => {
      unreadCounts()
        .then((counts) => {
          if (live) setMessages(counts.messages);
        })
        .catch(() => undefined);
    };
    pull();
    const stopNotes = subscribeNotifications(profile.id, pull);
    const stopRead = subscribeUnreadRefresh(pull);
    return () => {
      live = false;
      stopNotes();
      stopRead();
    };
  }, [session, profile]);

  useFocusEffect(
    useCallback(() => {
      if (!session || !profile) return;
      let live = true;
      unreadCounts()
        .then((counts) => {
          if (live) setMessages(counts.messages);
        })
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, [session, profile]),
  );

  // Demo mode (no session) stays available for design review. A real session
  // may only reach the dashboard once its profile is verified.
  if (session && !isProfileLoading && profile?.verificationStatus !== 'VERIFIED') {
    return <Redirect href="/(auth)/pending-verification" />;
  }

  return (
    <View style={styles.fill}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: true,
        tabBarStyle: [styles.tabBar, { height: bar, paddingBottom: bottom }],
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? 'home' : 'home-outline'}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? 'compass' : 'compass-outline'}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="my-rides"
        options={{
          title: 'Rides',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? 'car-sport' : 'car-sport-outline'}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
          tabBarBadge:
            (session ? messages : unreadMessageCount) > 0
              ? session
                ? messages
                : unreadMessageCount
              : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? 'chatbubbles' : 'chatbubbles-outline'}
              color={focused ? colors.accent : colors.textMuted}
              bump={session ? messages : unreadMessageCount}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? 'person' : 'person-outline'}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
    {session && isProfileLoading ? (
      <View style={styles.cover}>
        <LoadingState fill label="Checking your student profile…" />
      </View>
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.background,
    zIndex: 2,
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[1],
  },
  label: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  item: {
    minHeight: layout.minTouchTarget,
  },
  badge: {
    backgroundColor: colors.accent,
    color: colors.textInverse,
    fontFamily: typography.label.fontFamily,
    fontSize: typography.caption.fontSize,
  },
});
