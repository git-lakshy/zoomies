import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { ResendConfirmation } from '@/components/auth/resend-confirmation';
import { Screen } from '@/components/layout/screen';
import { Badge, Button, Card, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { authErrorMessage } from '@/lib/auth';
import type { StudentProfile, VerificationStatus } from '@/types/domain';

interface StatusCopy {
  badge: string;
  tone: 'warning' | 'info' | 'danger';
  title: string;
  message: string;
}

function statusCopy(profile: StudentProfile | null): StatusCopy {
  const status: VerificationStatus | undefined = profile?.verificationStatus;

  if (status === 'PENDING') {
    return {
      badge: 'Under review',
      tone: 'info',
      title: 'Verification in progress',
      message:
        'Your student verification is being reviewed. We will let you in as soon as it is approved.',
    };
  }

  if (status === 'REJECTED') {
    return {
      badge: 'Not approved',
      tone: 'danger',
      title: 'Verification was not approved',
      message:
        'We could not verify your student status. Contact support@zoomies.app so we can help.',
    };
  }

  if (status === 'UNVERIFIED' && profile) {
    return {
      badge: 'Not verified',
      tone: 'warning',
      title: 'This email is not a DSCE address',
      message: `Your email is confirmed, but it is not linked to a ${APP.launchCollege.shortName} student account. Sign up with your @${APP.launchCollege.emailDomain} email instead.`,
    };
  }

  return {
    badge: 'Verification pending',
    tone: 'warning',
    title: 'Confirm your college email',
    message:
      'Open the confirmation link we emailed you, then come back and check again. It can take a few seconds for the student record to update.',
  };
}

export function PendingVerification() {
  const router = useRouter();
  const { session, profile, profileError, isProfileLoading, refreshProfile, signOut } = useAuth();

  const [checking, setChecking] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!session) {
    return <Redirect href="/(auth)/welcome" />;
  }

  if (isProfileLoading) {
    return <LoadingState fill label="Checking your student profile…" />;
  }

  if (profile?.verificationStatus === 'VERIFIED') {
    return <Redirect href="/(tabs)/home" />;
  }

  const email = session.user.email ?? '';
  const copy = statusCopy(profile);

  const handleCheck = async () => {
    setChecking(true);
    setNotice(null);
    setError(null);

    try {
      const next = await refreshProfile();

      if (next?.verificationStatus === 'VERIFIED') {
        router.replace('/(tabs)/home');
      } else {
        setNotice(
          'Still waiting for verification. Confirm the link in your inbox, then try again.',
        );
      }
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setError(null);

    try {
      await signOut();
      router.replace('/(auth)/welcome');
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Verify your email" showBack={false} />

      <View style={styles.body}>
        <Card style={styles.card}>
          <View style={styles.iconWell}>
            <Ionicons name="shield-checkmark-outline" size={30} color={colors.accent} />
          </View>

          <Badge label={copy.badge} tone={copy.tone} icon="mail-unread-outline" />

          <Text variant="h2" align="center" style={styles.title}>
            {copy.title}
          </Text>
          <Text variant="bodySm" color="secondary" align="center" style={styles.message}>
            {copy.message}
          </Text>

          {email ? (
            <Text variant="caption" color="muted" align="center" style={styles.email}>
              {email}
            </Text>
          ) : null}
        </Card>

        {profileError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text variant="bodySm" color="danger" style={styles.errorText}>
              {profileError}
            </Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text variant="bodySm" color="danger" style={styles.errorText}>
              {error}
            </Text>
          </View>
        ) : null}

        {notice ? (
          <Text variant="bodySm" color="secondary" align="center" style={styles.notice}>
            {notice}
          </Text>
        ) : null}

        <Button
          label="Check again"
          size="lg"
          loading={checking}
          disabled={checking || signingOut}
          onPress={handleCheck}
          style={styles.primaryAction}
        />

        {email ? <ResendConfirmation email={email} style={styles.resend} /> : null}

        <Button
          label="Sign out"
          variant="ghost"
          size="md"
          loading={signingOut}
          disabled={checking || signingOut}
          onPress={handleSignOut}
          style={styles.signOut}
        />

        <Text variant="caption" color="muted" align="center" style={styles.footNote}>
          Confirmed your email on another device? Just come back here and tap Check again.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing[4],
  },
  card: {
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[6],
  },
  iconWell: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  title: {
    marginTop: spacing[1],
  },
  message: {
    maxWidth: 320,
  },
  email: {
    marginTop: spacing[1],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    marginTop: spacing[4],
    padding: spacing[3],
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
  },
  errorText: {
    flex: 1,
  },
  notice: {
    marginTop: spacing[4],
    maxWidth: 320,
    alignSelf: 'center',
  },
  primaryAction: {
    marginTop: spacing[6],
  },
  resend: {
    marginTop: spacing[4],
  },
  signOut: {
    marginTop: spacing[3],
  },
  footNote: {
    marginTop: spacing[5],
    maxWidth: 320,
    alignSelf: 'center',
  },
});
