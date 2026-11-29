import {
  IBMPlexMono_500Medium,
  useFonts as useMonoFonts,
} from '@expo-google-fonts/ibm-plex-mono';
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
  useFonts as useSansFonts,
} from '@expo-google-fonts/ibm-plex-sans';
import {
  Newsreader_600SemiBold,
  Newsreader_700Bold,
  useFonts as useSerifFonts,
} from '@expo-google-fonts/newsreader';
import { Stack } from 'expo-router';
import { hideAsync, preventAutoHideAsync } from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/components/auth/auth-provider';
import { colors } from '@/constants/theme';

preventAutoHideAsync().catch(() => {
  // Splash screen may already be hidden during fast refresh — safe to ignore.
});

export default function RootLayout() {
  const [sansLoaded, sansError] = useSansFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
  });
  const [serifLoaded, serifError] = useSerifFonts({
    Newsreader_600SemiBold,
    Newsreader_700Bold,
  });
  const [monoLoaded, monoError] = useMonoFonts({
    IBMPlexMono_500Medium,
  });
  const fontsLoaded = sansLoaded && serifLoaded && monoLoaded;
  const fontError = sansError ?? serifError ?? monoError;

  useEffect(() => {
    if (fontsLoaded || fontError) {
      hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    // Paints the native root view so there is never a white flash behind screens.
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="find-ride" />
          <Stack.Screen name="search-results" />
          <Stack.Screen name="offer-ride" />
          <Stack.Screen name="looking-for-ride" />
          <Stack.Screen name="listing/[id]" />
          <Stack.Screen name="notifications" />
          <Stack.Screen
            name="(dev)/ui-kit"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
