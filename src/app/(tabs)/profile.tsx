import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { spacing } from '@/constants/theme';
import { authErrorMessage } from '@/lib/auth';

export default function ProfileScreen() {
  const router = useRouter();
  const { session, profile, signOut } = useAuth();

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayName =
    profile?.full_name ?? session?.user.email?.split('@')[0] ?? 'Student';
  const email = profile?.email ?? session?.user.email ?? '';
  const isVerified = profile?.verification_status === 'VERIFIED';

  const handleSignOut = async () => {
    setSigningOut(true);
    setError(null);

    try {
      await signOut();
      setConfirmVisible(false);
      router.replace('/(auth)/welcome');
    } catch (caught) {
      setError(authErrorMessage(caught));
      setConfirmVisible(false);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Screen scroll edges={['top']}>
      <ScreenHeader title="Profile" showBack={false} />

      {session ? (
        <Card style={styles.accountCard}>
          <View style={styles.identityRow}>
            <Avatar name={displayName} size={56} ring />
            <View style={styles.identityCopy}>
              <Text variant="h3" numberOfLines={1}>
                {displayName}
              </Text>
              <Text variant="caption" color="muted" numberOfLines={1}>
                {email}
              </Text>
            </View>
          </View>

          <Badge
            label={isVerified ? 'Verified student' : 'Verification pending'}
            tone={isVerified ? 'success' : 'warning'}
            icon="shield-checkmark-outline"
            style={styles.badge}
          />

          {error ? (
            <Text variant="caption" color="danger" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <Button
            label="Sign out"
            variant="secondary"
            size="sm"
            onPress={() => setConfirmVisible(true)}
            style={styles.signOut}
          />
        </Card>
      ) : (
        <Card style={styles.accountCard}>
          <Text variant="bodyStrong">Demo mode</Text>
          <Text variant="caption" color="muted" style={styles.demoCopy}>
            You are browsing sample data. Log in with a verified DSCE account to use your real
            profile.
          </Text>
          <Button
            label="Back to welcome"
            variant="secondary"
            size="sm"
            onPress={() => router.replace('/(auth)/welcome')}
            style={styles.signOut}
          />
        </Card>
      )}

      <EmptyState
        icon="person-circle-outline"
        title="Profile settings arrive in Batch F"
        message="Editing your photo, course, year, privacy controls and blocked users are not built yet."
      />

      <ConfirmDialog
        visible={confirmVisible}
        title="Sign out of Zoomies?"
        message="Your saved session will be cleared on this device."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={handleSignOut}
        onCancel={() => setConfirmVisible(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  accountCard: {
    gap: spacing[3],
    marginTop: spacing[4],
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  badge: {
    alignSelf: 'flex-start',
  },
  error: {
    maxWidth: 320,
  },
  signOut: {
    alignSelf: 'flex-start',
    marginTop: spacing[1],
  },
  demoCopy: {
    maxWidth: 340,
  },
});
