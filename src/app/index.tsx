import { Redirect } from 'expo-router';

import { useAuth } from '@/components/auth/auth-provider';
import { Starting } from '@/components/home/starting';

/** Sends each person to the right place: welcome, waiting for their email, or home. */
export default function Index() {
  const { session, isLoading, profile, isProfileLoading } = useAuth();
  if (isLoading || isProfileLoading) return <Starting />;
  if (!session) return <Redirect href="/(auth)/welcome" />;
  if (profile?.verificationStatus !== 'VERIFIED')
    return <Redirect href="/(auth)/pending-verification" />;
  return <Redirect href="/(tabs)/home" />;
}
