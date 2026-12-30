import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';

import { Starting } from '@/components/home/starting';
import { Button, ErrorNote, Text } from '@/components/ui';
import { APP, SUPPORT_EMAIL } from '@/constants/config';
import { authErrorMessage } from '@/lib/auth';
import type { VerificationStatus } from '@/types/domain';

import { AuthPage } from './auth-page';
import { useAuth } from './auth-provider';
import { ResendConfirmation } from './resend-confirmation';

function wordsFor(status: VerificationStatus | undefined, email: string) {
  if (status === 'PENDING') {
    return {
      title: 'We’re checking your account',
      lead: 'Someone is looking at it. You can use Zoomies as soon as they’re done.',
    };
  }
  if (status === 'REJECTED') {
    return {
      title: 'We couldn’t confirm you',
      lead: `If you study at ${APP.college.short}, write to ${SUPPORT_EMAIL} and we’ll sort it out.`,
    };
  }
  if (status === 'UNVERIFIED') {
    return {
      title: `That isn’t a ${APP.college.short} address`,
      lead: `${email} is confirmed, but Zoomies needs an @${APP.college.domain} email. Sign out and join with that one.`,
    };
  }
  return {
    title: 'Confirm your college email',
    lead: `Tap the link we sent to ${email}, then come back and check again.`,
  };
}

/** Signed in, but not cleared to use the board yet. */
export function PendingVerification() {
  const router = useRouter();
  const { session, profile, profileError, isProfileLoading, refreshProfile, signOut } = useAuth();
  const [busy, setBusy] = useState<'check' | 'out' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!session) return <Redirect href="/(auth)/welcome" />;
  if (isProfileLoading) return <Starting />;
  if (profile?.verificationStatus === 'VERIFIED') return <Redirect href="/(tabs)/home" />;

  const email = session.user.email ?? '';
  const words = wordsFor(profile?.verificationStatus, email);

  const run = async (name: 'check' | 'out', work: () => Promise<void>) => {
    setBusy(name);
    setError(null);
    setNote(null);
    try {
      await work();
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  };

  return (
    <AuthPage vehicle="scooter" back={false} title={words.title} lead={words.lead}>
      {(error ?? profileError) ? <ErrorNote message={error ?? profileError ?? ''} /> : null}
      {note ? (
        <Text variant="small" color="soft">
          {note}
        </Text>
      ) : null}
      <Button
        label="Check again"
        busy={busy === 'check'}
        onPress={() =>
          run('check', async () => {
            const next = await refreshProfile();
            if (next?.verificationStatus === 'VERIFIED') router.replace('/(tabs)/home');
            else setNote('Not yet. The link can take a few seconds to register.');
          })
        }
      />
      {email ? <ResendConfirmation email={email} /> : null}
      <Button
        label="Sign out"
        kind="plain"
        size="md"
        busy={busy === 'out'}
        onPress={() =>
          run('out', async () => {
            await signOut();
            router.replace('/(auth)/welcome');
          })
        }
      />
    </AuthPage>
  );
}
