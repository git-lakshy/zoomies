import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ErrorNote, Field, Icon, Tap, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { TERMS_VERSION } from '@/constants/legal';
import { colors, space } from '@/constants/theme';
import { authErrorMessage, resolveCollegeForEmail } from '@/lib/auth';

import { AuthPage } from './auth-page';
import { useAuth } from './auth-provider';
import { CollegeEmailField, emailProblem, fullEmail } from './college-email';
import { ResendConfirmation } from './resend-confirmation';

export function SignUpForm() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const problems = {
    name: name.trim().length < 2 ? 'Tell people your name' : undefined,
    email: emailProblem(email),
    password: password.length < 8 ? 'Use at least 8 characters' : undefined,
    agreed: agreed ? undefined : 'Read and agree to the terms first',
  };

  const submit = async () => {
    setTried(true);
    if (Object.values(problems).some(Boolean)) return;
    setBusy(true);
    setError(null);
    try {
      const address = fullEmail(email);
      const college = await resolveCollegeForEmail(address);
      const result = await signUp({
        fullName: name,
        email: address,
        password,
        collegeId: college.id,
        termsVersion: TERMS_VERSION,
      });
      if (result.needsEmailConfirmation) setSentTo(result.email);
      else router.replace('/');
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthPage
        vehicle="scooter"
        title="Check your college inbox"
        lead={`We sent a link to ${sentTo}. Tap it, then come back here and log in.`}
      >
        <Button label="I have confirmed it" onPress={() => router.replace('/(auth)/login')} />
        <ResendConfirmation email={sentTo} />
        <Text variant="small" color="muted">
          Nothing there? Look in spam. College mail can take a couple of minutes.
        </Text>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      vehicle="waver"
      title="Join your college"
      lead={`${APP.college.short} students only. That’s the point.`}
    >
      {error ? <ErrorNote message={error} /> : null}
      <Field
        label="Your name"
        value={name}
        onChangeText={setName}
        placeholder="As your friends know you"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        icon="person-outline"
        error={tried ? problems.name : undefined}
      />
      <CollegeEmailField
        value={email}
        onChange={setEmail}
        error={tried ? problems.email : undefined}
        hint="We send one link to check it is yours. Other students never see it."
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        icon="lock-closed-outline"
        error={tried ? problems.password : undefined}
      />
      <View style={styles.agree}>
        <Tap
          accessibilityRole="checkbox"
          accessibilityLabel="I agree to the terms and the privacy policy"
          accessibilityState={{ checked: agreed }}
          hitSlop={12}
          depth={0.9}
          onPress={() => setAgreed(!agreed)}
          style={[
            styles.box,
            agreed ? styles.boxOn : null,
            tried && !agreed ? { borderColor: colors.stop } : null,
          ]}
        >
          {agreed ? <Icon name="checkmark" size={18} /> : null}
        </Tap>
        <Text variant="small" style={styles.grow}>
          I agree to the{' '}
          <Text
            variant="small"
            color="sign"
            accessibilityRole="link"
            style={styles.link}
            onPress={() => router.push('/legal/terms')}
          >
            terms
          </Text>{' '}
          and the{' '}
          <Text
            variant="small"
            color="sign"
            accessibilityRole="link"
            style={styles.link}
            onPress={() => router.push('/legal/privacy')}
          >
            privacy policy
          </Text>
          .
        </Text>
      </View>
      {tried && problems.agreed ? (
        <Text variant="tiny" color="stop">
          {problems.agreed}
        </Text>
      ) : null}
      <Button label="Make my account" busy={busy} onPress={submit} />
      <Button
        label="I already have one"
        kind="plain"
        size="md"
        onPress={() => router.replace('/(auth)/login')}
      />
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  agree: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  box: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.field,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  boxOn: { borderColor: colors.ink, backgroundColor: colors.taxi },
  grow: { flex: 1 },
  link: { textDecorationLine: 'underline' },
});
