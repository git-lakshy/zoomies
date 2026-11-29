import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { LoadingState } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { unreadMessageCount } from '@/data/mock';
import { subscribeNotifications, subscribeUnreadRefresh, unreadCounts } from '@/lib/rides';

export default function TabsLayout() {
  const { session, profile, isProfileLoading } = useAuth();
  const [messages, setMessages] = useState(0);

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
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={22}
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
            <Ionicons
              name={focused ? 'compass' : 'compass-outline'}
              size={22}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="my-rides"
        options={{
          title: 'My Rides',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'car-sport' : 'car-sport-outline'}
              size={22}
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
            <Ionicons
              name={focused ? 'chatbubbles' : 'chatbubbles-outline'}
              size={22}
              color={focused ? colors.accent : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={22}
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
    paddingTop: 6,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 14,
  },
  item: {
    paddingBottom: 2,
  },
  badge: {
    backgroundColor: colors.accent,
    color: colors.textInverse,
    fontFamily: fonts.bold,
    fontSize: 10,
  },
});
