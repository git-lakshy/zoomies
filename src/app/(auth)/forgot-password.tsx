import { useState } from 'react';

import { AuthPage } from '@/components/auth/auth-page';
import { CollegeEmailField, emailProblem, fullEmail } from '@/components/auth/college-email';
import { Button, ErrorNote, Text } from '@/components/ui';
import { authErrorMessage, requestPasswordReset } from '@/lib/auth';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setTried(true);
    if (emailProblem(email)) return;
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(fullEmail(email));
      setSent(true);
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthPage
      vehicle="scooter"
      title="Forgot your password?"
      lead="We send a link to your college email. Open it on this phone."
    >
      {error ? <ErrorNote message={error} /> : null}
      <CollegeEmailField
        value={email}
        onChange={(value) => {
          setEmail(value);
          setSent(false);
        }}
        error={tried ? emailProblem(email) : undefined}
      />
      <Button label={sent ? 'Send it again' : 'Send the link'} busy={busy} onPress={send} />
      {sent ? (
        <Text variant="small" color="go">
          If {fullEmail(email)} has an account, the link is on its way.
        </Text>
      ) : null}
    </AuthPage>
  );
}
