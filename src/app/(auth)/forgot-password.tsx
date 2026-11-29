import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button, Input, ScreenHeader, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { spacing } from '@/constants/theme';
import { isValidEmail, requestPasswordReset } from '@/lib/auth';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!isValidEmail(email)) {
      setError('Enter your college email');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send the reset email');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen scroll footer={<Button label="Send reset link" loading={sending} onPress={send} />}>
      <ScreenHeader title="Reset password" />
      <View style={styles.form}>
        <Text variant="bodySm" color="secondary">
          We email a link to @{APP.launchCollege.emailDomain}. Open it on this device.
        </Text>
        <Input
          label="College email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder={`you@${APP.launchCollege.emailDomain}`}
        />
        {sent ? (
          <Text variant="bodySm" color="success">
            If that account exists, the link is on its way.
          </Text>
        ) : null}
        {error ? (
          <Text variant="caption" color="danger">
            {error}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing[4],
    marginTop: spacing[4],
  },
});
