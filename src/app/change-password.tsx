import { useState } from 'react';

import { PasswordForm } from '@/components/auth/password-form';
import { Screen } from '@/components/layout/screen';
import { Button, Header, Text, useLeave } from '@/components/ui';

export default function ChangePasswordScreen() {
  const leave = useLeave();
  const [done, setDone] = useState(false);
  return (
    <Screen header={<Header title="Change password" />}>
      {done ? (
        <>
          <Text color="soft">Saved. Use the new one next time you log in.</Text>
          <Button label="Done" onPress={leave} />
        </>
      ) : (
        <PasswordForm onDone={() => setDone(true)} />
      )}
    </Screen>
  );
}
