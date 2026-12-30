import {
  AnekLatin_400Regular,
  AnekLatin_500Medium,
  AnekLatin_600SemiBold,
  AnekLatin_700Bold,
  AnekLatin_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/anek-latin';
import { Stack } from 'expo-router';
import { hideAsync, preventAutoHideAsync } from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlertsProvider } from '@/components/alerts/alerts-provider';
import { AuthProvider } from '@/components/auth/auth-provider';
import { colors } from '@/constants/theme';

preventAutoHideAsync().catch(() => undefined);

const rise = { animation: 'slide_from_bottom' } as const;

export default function RootLayout() {
  const [ready, failed] = useFonts({
    AnekLatin_400Regular,
    AnekLatin_500Medium,
    AnekLatin_600SemiBold,
    AnekLatin_700Bold,
    AnekLatin_800ExtraBold,
  });

  useEffect(() => {
    // The native view behind the screens, so nothing flashes white between them.
    SystemUI.setBackgroundColorAsync(colors.page).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (ready || failed) hideAsync().catch(() => undefined);
  }, [ready, failed]);

  if (!ready && !failed) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AlertsProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              contentStyle: { backgroundColor: colors.page },
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="find-ride" options={rise} />
            <Stack.Screen name="offer-ride" options={rise} />
            <Stack.Screen name="looking-for-ride" options={rise} />
          </Stack>
        </AlertsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
