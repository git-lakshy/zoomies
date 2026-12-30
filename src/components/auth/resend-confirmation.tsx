import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { space } from '@/constants/theme';
import { authErrorMessage, getResendCooldownSeconds, resendConfirmationEmail } from '@/lib/auth';

/** Sends the confirmation link again, at most once a minute wherever it is shown. */
export function ResendConfirmation({ email }: { email: string }) {
  const [wait, setWait] = useState(() => getResendCooldownSeconds(email));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = async () => {
    setBusy(true);
    setResult(null);
    try {
      await resendConfirmationEmail(email);
      setResult({ ok: true, text: `Sent again to ${email}.` });
    } catch (caught) {
      setResult({ ok: false, text: authErrorMessage(caught) });
    } finally {
      setWait(getResendCooldownSeconds(email));
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Button
        label={wait > 0 ? `Send it again in ${wait}s` : 'Send the link again'}
        kind="soft"
        size="md"
        onPage
        busy={busy}
        disabled={wait > 0}
        onPress={send}
      />
      {result ? (
        <Text variant="tiny" color={result.ok ? 'go' : 'stop'} align="center">
          {result.text}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space.sm } });
