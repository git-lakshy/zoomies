import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';
import {
  authErrorMessage,
  getResendCooldownSeconds,
  resendConfirmationEmail,
} from '@/lib/auth';

export interface ResendConfirmationProps {
  email: string;
  style?: StyleProp<ViewStyle>;
  onSent?: () => void;
}

/**
 * Resend button with a shared 60-second cooldown. Used on the sign-up
 * confirmation view, the login form (email not confirmed) and the
 * pending-verification screen.
 */
export function ResendConfirmation({ email, style, onSent }: ResendConfirmationProps) {
  const [cooldown, setCooldown] = useState(() => getResendCooldownSeconds(email));
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setCooldown((value) => Math.max(0, value - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const handlePress = async () => {
    if (sending || cooldown > 0) {
      return;
    }

    setSending(true);
    setMessage(null);
    setError(null);

    try {
      await resendConfirmationEmail(email);
      setCooldown(getResendCooldownSeconds(email));
      setMessage(`Confirmation email sent to ${email.trim().toLowerCase()}.`);
      onSent?.();
    } catch (caught) {
      setError(authErrorMessage(caught));
      setCooldown(getResendCooldownSeconds(email));
    } finally {
      setSending(false);
    }
  };

  const label =
    cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend confirmation email';

  return (
    <View style={[styles.container, style]}>
      <Button
        label={label}
        variant="secondary"
        size="sm"
        loading={sending}
        disabled={sending || cooldown > 0}
        onPress={handlePress}
        fullWidth={false}
      />
      {message ? (
        <Text variant="caption" color="success" align="center" style={styles.feedback}>
          {message}
        </Text>
      ) : null}
      {error ? (
        <Text variant="caption" color="danger" align="center" style={styles.feedback}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing[2],
  },
  feedback: {
    maxWidth: 320,
  },
});
