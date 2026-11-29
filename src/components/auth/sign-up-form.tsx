import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { ResendConfirmation } from '@/components/auth/resend-confirmation';
import { Screen } from '@/components/layout/screen';
import { Badge, Button, Card, Input, ScreenHeader, Text, ToggleRow } from '@/components/ui';
import { APP } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import {
  authErrorMessage,
  isValidEmail,
  looksLikeLaunchCollegeEmail,
  resolveCollegeForEmail,
} from '@/lib/auth';

export function SignUpForm() {
  const router = useRouter();
  const { signUp, isConfigured } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const emailValid = isValidEmail(email);
  const emailIsCollege = looksLikeLaunchCollegeEmail(email);
  const nameValid = fullName.trim().length >= 2;
  const passwordValid = password.length >= 8;
  const confirmValid = confirmPassword.length > 0 && password === confirmPassword;
  const canSubmit =
    nameValid &&
    emailValid &&
    emailIsCollege &&
    passwordValid &&
    confirmValid &&
    acceptedTerms &&
    !submitting &&
    isConfigured;

  const handleSubmit = async () => {
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const college = await resolveCollegeForEmail(email);
      const result = await signUp({
        fullName,
        email,
        password,
        collegeId: college.id,
      });

      if (result.needsEmailConfirmation) {
        setConfirmationEmail(result.email);
      } else {
        // Let the entry gate decide between the dashboard and the pending screen.
        router.replace('/');
      }
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmationEmail) {
    return (
      <Screen scroll>
        <ScreenHeader title="Check your email" onBack={() => router.back()} />
        <View style={styles.confirmation}>
          <Card style={styles.confirmationCard}>
            <View style={styles.successIcon}>
              <Ionicons name="mail-unread-outline" size={30} color={colors.success} />
            </View>
            <Text variant="h3" align="center">
              Confirm your college email
            </Text>
            <Text variant="bodySm" color="secondary" align="center" style={styles.confirmationCopy}>
              We sent a confirmation link to {confirmationEmail}. Open it, confirm your email, then
              come back to the app and log in.
            </Text>
            <Badge label="Verification required" tone="info" icon="shield-checkmark-outline" />
          </Card>

          <ResendConfirmation email={confirmationEmail} style={styles.resend} />

          <Button
            label="Go to log in"
            onPress={() => router.replace('/(auth)/login')}
            style={styles.confirmationAction}
          />
          <Text variant="caption" color="muted" align="center" style={styles.footNote}>
            No link? Check spam, then wait a minute before resending.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ScreenHeader title="Create account" subtitle="Verified students only" />

      <View style={styles.intro}>
        <Text variant="h2">Join your campus</Text>
        <Text variant="bodySm" color="secondary" style={styles.introCopy}>
          We confirm your college email before you can browse rides, post a journey, or request a
          seat.
        </Text>
      </View>

      <View style={styles.collegeCard}>
        <View style={styles.collegeIcon}>
          <Ionicons name="school-outline" size={20} color={colors.accent} />
        </View>
        <View style={styles.collegeCopy}>
          <Text variant="bodyStrong">
            {APP.launchCollege.shortName} · {APP.launchCollege.city}
          </Text>
          <Text variant="caption" color="muted">
            {APP.launchCollege.name}
          </Text>
        </View>
        <Badge label="Verified" tone="success" icon="shield-checkmark-outline" />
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

      <View style={styles.form}>
        <Input
          label="Full name"
          required
          value={fullName}
          onChangeText={setFullName}
          placeholder="e.g. Ananya Rao"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          leftIcon="person-outline"
          error={fullName.length > 0 && !nameValid ? 'Enter your name.' : undefined}
        />

        <Input
          label="College email"
          required
          value={email}
          onChangeText={setEmail}
          placeholder={`you@${APP.launchCollege.emailDomain}`}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          leftIcon="mail-outline"
          error={
            email.length > 0 && !emailValid
              ? 'Enter a valid email address.'
              : emailValid && !emailIsCollege
                ? `Use your @${APP.launchCollege.emailDomain} email.`
                : undefined
          }
          hint={`Only @${APP.launchCollege.emailDomain} addresses are accepted.`}
        />

        <Input
          label="Password"
          required
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          leftIcon="lock-closed-outline"
          error={password.length > 0 && !passwordValid ? 'Use at least 8 characters.' : undefined}
        />

        <Input
          label="Confirm password"
          required
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          leftIcon="lock-closed-outline"
          error={
            confirmPassword.length > 0 && !confirmValid ? 'Passwords do not match.' : undefined
          }
        />

        <ToggleRow
          label="Accept Terms & Privacy"
          description="You must accept to create an account. The legal screens arrive in Batch F."
          value={acceptedTerms}
          onValueChange={setAcceptedTerms}
        />
      </View>

      <Button
        label="Create account"
        size="lg"
        loading={submitting}
        disabled={!canSubmit}
        onPress={handleSubmit}
        style={styles.submit}
      />

      {!canSubmit && !submitting ? (
        <Text variant="caption" color="muted" align="center" style={styles.disabledHint}>
          Fill in every field and accept the terms to continue.
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/(auth)/login')}
        style={styles.switchLink}
      >
        <Text variant="bodySm" color="muted">
          Already have an account?{' '}
          <Text variant="bodyStrong" color="accent">
            Log in
          </Text>
        </Text>
      </Pressable>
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
  collegeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginTop: spacing[5],
    padding: spacing[3] + 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  collegeIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  collegeCopy: {
    flex: 1,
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
  form: {
    gap: spacing[4],
    marginTop: spacing[5],
  },
  submit: {
    marginTop: spacing[6],
  },
  disabledHint: {
    marginTop: spacing[2],
  },
  switchLink: {
    alignSelf: 'center',
    marginTop: spacing[5],
    paddingVertical: spacing[2],
  },
  confirmation: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: spacing[10],
  },
  confirmationCard: {
    alignItems: 'center',
    gap: spacing[2],
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successSoft,
    marginBottom: spacing[2],
  },
  confirmationCopy: {
    maxWidth: 320,
  },
  resend: {
    marginTop: spacing[5],
  },
  confirmationAction: {
    marginTop: spacing[4],
  },
  footNote: {
    marginTop: spacing[3],
  },
});
