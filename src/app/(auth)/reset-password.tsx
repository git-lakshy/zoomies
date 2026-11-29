import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { Button, Input, ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { updatePassword } from '@/lib/auth';
import { firstError, validatePassword } from '@/lib/validation';

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const problem = firstError(validatePassword(password, confirm));
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Open the reset link again, then set a password.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll footer={<Button label="Set password" loading={saving} onPress={save} />}>
      <ScreenHeader title="New password" showBack={false} />
      <View style={styles.form}>
        <Text variant="bodySm" color="secondary">
          Choose a password of at least 8 characters.
        </Text>
        <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Input label="Confirm" value={confirm} onChangeText={setConfirm} secureTextEntry />
        {done ? (
          <Text variant="bodySm" color="success">
            Password set. You can log in.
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
