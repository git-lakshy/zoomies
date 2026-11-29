import { Redirect } from 'expo-router';

import { useAuth } from '@/components/auth/auth-provider';
import { LoadingState } from '@/components/ui';

/**
 * Entry route. A persisted Supabase session is only sent to the dashboard once
 * the student's profile is loaded and verified. Everyone else starts at Welcome
 * (or the pending-verification screen while an email is unconfirmed).
 */
export default function Index() {
  const { session, isLoading, profile, isProfileLoading } = useAuth();

  if (isLoading) {
    return <LoadingState fill label="Checking your session…" />;
  }

  if (!session) {
    return <Redirect href="/(auth)/welcome" />;
  }

  if (isProfileLoading) {
    return <LoadingState fill label="Checking your student profile…" />;
  }

  if (profile?.verification_status !== 'VERIFIED') {
    return <Redirect href="/(auth)/pending-verification" />;
  }

  return <Redirect href="/(tabs)/home" />;
}
