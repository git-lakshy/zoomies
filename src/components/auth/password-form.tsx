import { useState } from 'react';

import { Button, ErrorNote, Field } from '@/components/ui';
import { authErrorMessage, updatePassword } from '@/lib/auth';

/** One password field with a show button. Typing it twice is not asked for. */
export function PasswordForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setTried(true);
    if (password.length < 8) return;
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      onDone();
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {error ? <ErrorNote message={error} /> : null}
      <Field
        label="New password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        icon="lock-closed-outline"
        returnKeyType="done"
        onSubmitEditing={save}
        error={tried && password.length < 8 ? 'Use at least 8 characters' : undefined}
        hint="Tap the eye to check what you typed."
      />
      <Button label="Save password" busy={busy} onPress={save} />
    </>
  );
}
