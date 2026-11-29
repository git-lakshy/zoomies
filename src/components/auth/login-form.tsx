import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { ResendConfirmation } from '@/components/auth/resend-confirmation';
import { Screen } from '@/components/layout/screen';
import { Button, Input, ScreenHeader, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { authErrorMessage, isEmailNotConfirmedError, isValidEmail } from '@/lib/auth';

export function LoginForm() {
  const router = useRouter();
  const { signIn, isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const canSubmit = isValidEmail(email) && password.length > 0 && !submitting && isConfigured;

  const handleSubmit = async () => {
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setNeedsConfirmation(false);

    try {
      await signIn(email, password);
      // Let the entry gate decide between the dashboard and the pending screen.
      router.replace('/');
    } catch (caught) {
      setNeedsConfirmation(isEmailNotConfirmedError(caught));
      setError(authErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);

    if (needsConfirmation) {
      setNeedsConfirmation(false);
      setError(null);
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Log in" subtitle="Verified students only" />

      <View style={styles.intro}>
        <Text variant="h2">Welcome back</Text>
        <Text variant="bodySm" color="secondary" style={styles.introCopy}>
          Sign in with your {APP.launchCollege.shortName} email to find rides and coordinate with
          other students.
        </Text>
      </View>

      {!isConfigured ? (
        <View style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={18} color={colors.danger} />
          <Text variant="bodySm" color="danger" style={styles.errorText}>
            Backend not configured. Add the Supabase URL and anon key to .env.local, then restart
            Expo.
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

      {needsConfirmation && isValidEmail(email) ? (
        <ResendConfirmation email={email} style={styles.resend} />
      ) : null}

      <View style={styles.form}>
        <Input
          label="College email"
          required
          value={email}
          onChangeText={handleEmailChange}
          placeholder={`you@${APP.launchCollege.emailDomain}`}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          leftIcon="mail-outline"
          error={email.length > 0 && !isValidEmail(email) ? 'Enter a valid email address.' : undefined}
        />

        <Input
          label="Password"
          required
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          leftIcon="lock-closed-outline"
        />
      </View>

      <Button
        label="Log in"
        size="lg"
        loading={submitting}
        disabled={!canSubmit}
        onPress={handleSubmit}
        style={styles.submit}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/(auth)/sign-up')}
        style={styles.switchLink}
      >
        <Text variant="bodySm" color="muted">
          New to Zoomies? <Text variant="bodyStrong" color="accent">Create an account</Text>
        </Text>
      </Pressable>

      <Text variant="caption" color="muted" align="center" style={styles.note}>
        Demo mode is still available from the welcome screen for design review.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: spacing[4],
  },
  introCopy: {
    marginTop: spacing[2],
    maxWidth: 420,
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
  resend: {
    marginTop: spacing[4],
  },
  form: {
    gap: spacing[4],
    marginTop: spacing[6],
  },
  submit: {
    marginTop: spacing[6],
  },
  switchLink: {
    alignSelf: 'center',
    marginTop: spacing[5],
    paddingVertical: spacing[2],
  },
  note: {
    marginTop: spacing[4],
    maxWidth: 340,
    alignSelf: 'center',
  },
});
