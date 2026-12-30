import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ErrorNote, Field } from '@/components/ui';
import { space } from '@/constants/theme';
import { authErrorMessage, isEmailNotConfirmedError } from '@/lib/auth';

import { AuthPage } from './auth-page';
import { useAuth } from './auth-provider';
import { CollegeEmailField, emailProblem, fullEmail } from './college-email';
import { ResendConfirmation } from './resend-confirmation';

export function LoginForm() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const submit = async (address = fullEmail(email), secret = password) => {
    setBusy(true);
    setError(null);
    setUnconfirmed(false);
    try {
      await signIn(address, secret);
      router.replace('/');
    } catch (caught) {
      setUnconfirmed(isEmailNotConfirmedError(caught));
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };
  const check = () => {
    setTried(true);
    if (!emailProblem(email) && password) void submit();
  };

  return (
    <AuthPage title="Log in" lead="Use the college email you signed up with.">
      {error ? <ErrorNote message={error} /> : null}
      {unconfirmed ? <ResendConfirmation email={fullEmail(email)} /> : null}
      <CollegeEmailField
        value={email}
        onChange={(value) => {
          setEmail(value);
          setUnconfirmed(false);
        }}
        error={tried ? emailProblem(email) : undefined}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        icon="lock-closed-outline"
        returnKeyType="go"
        onSubmitEditing={check}
        error={tried && !password ? 'Enter your password' : undefined}
      />
      <Button label="Log in" busy={busy} onPress={check} />
      <View style={styles.links}>
        <Button
          label="Forgot password"
          kind="plain"
          size="md"
          onPress={() => router.push('/(auth)/forgot-password')}
        />
        <Button
          label="Make an account"
          kind="plain"
          size="md"
          onPress={() => router.replace('/(auth)/sign-up')}
        />
      </View>
      {__DEV__ && process.env.EXPO_PUBLIC_DEV_LOGIN === '1' ? (
        <Button
          label="Dev login"
          kind="soft"
          onPage
          size="md"
          onPress={() =>
            submit(
              process.env.EXPO_PUBLIC_DEV_LOGIN_EMAIL ?? '',
              process.env.EXPO_PUBLIC_DEV_LOGIN_PASSWORD ?? '',
            )
          }
        />
      ) : null}
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
});
