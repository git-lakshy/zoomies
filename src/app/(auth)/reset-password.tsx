import { useLinkingURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { AuthPage } from '@/components/auth/auth-page';
import { useAuth } from '@/components/auth/auth-provider';
import { PasswordForm } from '@/components/auth/password-form';
import { Loader } from '@/components/scene/loader';
import { Button } from '@/components/ui';
import { openResetLink } from '@/lib/auth';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const url = useLinkingURL();
  const [state, setState] = useState<'opening' | 'ready' | 'expired' | 'done'>('opening');

  useEffect(() => {
    let live = true;
    openResetLink(url)
      .catch(() => false)
      .then((ok) => {
        if (live) setState((old) => (old === 'done' ? old : ok ? 'ready' : 'expired'));
      });
    return () => {
      live = false;
    };
  }, [url]);

  if (state === 'opening') {
    return (
      <AuthPage back={false} title="New password">
        <Loader vehicle="scooter" label="Opening your link" />
      </AuthPage>
    );
  }
  if (state === 'done') {
    return (
      <AuthPage back={false} title="Password saved" lead="You’re logged in on this phone.">
        <Button label="Go to rides" onPress={() => router.replace('/')} />
      </AuthPage>
    );
  }
  if (state === 'expired' && !session) {
    return (
      <AuthPage
        vehicle="scooter"
        title="That link has expired"
        lead="Reset links work once, for a short while. Ask for a new one."
      >
        <Button label="Send a new link" onPress={() => router.replace('/(auth)/forgot-password')} />
      </AuthPage>
    );
  }
  return (
    <AuthPage back={false} title="Pick a new password">
      <PasswordForm onDone={() => setState('done')} />
    </AuthPage>
  );
}
