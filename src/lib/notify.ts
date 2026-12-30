import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { clock, departsAt } from '@/lib/format';
import type { Trip } from '@/lib/pages';

/** System notifications: shown now, scheduled before a ride, or pushed from the server. */

const CHANNEL = 'rides';
const REMINDERS_KEY = 'zoomies.reminders';
const REMIND_MINUTES = 30;

export interface Alert {
  title: string;
  body: string;
  /** Screen to open when it is tapped, like `/listing/123`. */
  url?: string;
}

export type AlertAccess = 'on' | 'ask' | 'blocked';

export const alertsSupported = true;

let onScreen: string | null = null;

/** The screen being looked at. Alerts that would only open it again stay quiet. */
export function setOnScreen(url: string | null): void {
  onScreen = url;
}

export function setUpAlerts(): void {
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const show = onScreen === null || request.content.data?.url !== onScreen;
      return {
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: show,
        shouldSetBadge: false,
      };
    },
  });
  // Android 13 only asks for permission once a channel exists.
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Rides and chats',
      // The lint plugin cannot follow this export through the package's types file.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 120, 80, 120],
      lightColor: '#FFC727',
    }).catch(() => undefined);
  }
}

export async function alertAccess(): Promise<AlertAccess> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? 'on' : canAskAgain ? 'ask' : 'blocked';
}

export async function askForAlerts(): Promise<AlertAccess> {
  await Notifications.requestPermissionsAsync();
  return alertAccess();
}

/** Shows a system notification now. False when the student has not allowed them. */
export async function showAlert({ title, body, url }: Alert): Promise<boolean> {
  if ((await alertAccess()) !== 'on') return false;
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: url ? { url } : {}, sound: true },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  });
  return true;
}

export async function remindersOn(): Promise<boolean> {
  return (await AsyncStorage.getItem(REMINDERS_KEY)) !== 'off';
}

export async function setReminders(on: boolean): Promise<void> {
  await AsyncStorage.setItem(REMINDERS_KEY, on ? 'on' : 'off');
  if (!on) await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Keeps one reminder per confirmed ride, half an hour before it leaves. These live on the phone,
 * so they arrive without a server or a connection.
 */
export async function scheduleReminders(trips: Trip[]): Promise<void> {
  if ((await alertAccess()) !== 'on' || !(await remindersOn())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const confirmed = trips.filter(
    (trip) => !trip.past && (trip.role === 'HOSTING' || trip.role === 'RIDING'),
  );
  for (const { listing } of confirmed.slice(0, 20)) {
    const leaves = departsAt(listing.departureDate, listing.departureTime);
    const date = new Date(leaves.getTime() - REMIND_MINUTES * 60_000);
    if (date.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `ride-${listing.id}`,
      content: {
        title: `You leave in ${REMIND_MINUTES} minutes`,
        body: `${clock(listing.departureTime)} to ${listing.destination}. Pickup: ${listing.pickup ?? listing.origin}`,
        data: { url: `/listing/${listing.id}` },
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

/** Address for server push. Null in Expo Go on Android, and until Firebase is set up for the build. */
export async function pushToken(): Promise<string | null> {
  if (Platform.OS === 'android' && isRunningInExpoGo()) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId || (await alertAccess()) !== 'on') return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

/** For signing out: nothing about this account should reach the phone afterwards. */
export async function clearAlerts(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

/** Opens the right screen when a notification is tapped, including one that started the app. */
export function useAlertTaps(open: (url: string) => void): void {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    Notifications.clearLastNotificationResponse();
    open(url);
  }, [open, response]);
}
