import { Redirect, Tabs } from 'expo-router';

import { useAuth } from '@/components/auth/auth-provider';
import { Starting } from '@/components/home/starting';
import { TabBar } from '@/components/home/tab-bar';

export default function TabsLayout() {
  const { session, isLoading, isProfileLoading, profile } = useAuth();
  if (isLoading || isProfileLoading) return <Starting />;
  // Signed out means the preview. A real account has to have its college email confirmed.
  if (session && profile?.verificationStatus !== 'VERIFIED') {
    return <Redirect href="/(auth)/pending-verification" />;
  }
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="board" />
      <Tabs.Screen name="rides" />
      <Tabs.Screen name="chats" />
    </Tabs>
  );
}
