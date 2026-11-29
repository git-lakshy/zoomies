import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase client for Zoomies.
 *
 * Phase 3 is approved, but the project URL and anon key are supplied by the
 * owner through `.env.local`. Nothing here connects until both values exist.
 * Never put the service-role key in an EXPO_PUBLIC_* variable: Expo inlines
 * those values into the client bundle.
 */

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const supabaseConfig = {
  url,
  anonKey,
  isConfigured: url.length > 0 && anonKey.length > 0,
  missing: [
    ...(url.length === 0 ? ['EXPO_PUBLIC_SUPABASE_URL'] : []),
    ...(anonKey.length === 0 ? ['EXPO_PUBLIC_SUPABASE_ANON_KEY'] : []),
  ],
} as const;

let client: SupabaseClient | null = null;

/** Returns the shared client, or null while the project is not configured. */
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseConfig.isConfigured) {
    return null;
  }

  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // Expo Router handles deep links; Supabase must not parse the URL itself.
        detectSessionInUrl: false,
      },
    });
  }

  return client;
}

/** Use from features that cannot work without a configured backend. */
export function requireSupabaseClient(): SupabaseClient {
  const instance = getSupabaseClient();

  if (!instance) {
    throw new Error(
      `Supabase is not configured. Add ${supabaseConfig.missing.join(
        ' and ',
      )} to .env.local, then restart Expo.`,
    );
  }

  return instance;
}
