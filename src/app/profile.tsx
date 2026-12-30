import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { PreviewNote } from '@/components/home/preview-note';
import { Screen } from '@/components/layout/screen';
import { StudentCard } from '@/components/ride/student-profile';
import { Loader } from '@/components/scene/loader';
import { Button, Confirm, ErrorNote, Group, Header, Row, Text } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/constants/config';
import { space } from '@/constants/theme';
import { loadStudentPage } from '@/lib/pages';
import { useAction } from '@/lib/use-action';
import { useLoad } from '@/lib/use-load';

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, isPreview, signOut } = useAuth();
  const { run, busy, error } = useAction();
  const [leaving, setLeaving] = useState(false);
  // The profile itself is part of the key, so an edit shows as soon as you come back.
  const me = useLoad(JSON.stringify(profile), async () =>
    profile ? loadStudentPage(profile.id) : null,
  );

  return (
    <Screen header={<Header title="You" />}>
      <PreviewNote />
      {me.loading ? <Loader vehicle="scooter" label="Getting your profile" /> : null}
      {me.error ? <ErrorNote message={me.error} onRetry={me.retry} /> : null}
      {me.data ? (
        <>
          <StudentCard page={me.data} />
          <View style={styles.pair}>
            <Button
              label="Edit"
              icon="pencil"
              size="md"
              grow
              onPress={() => router.push('/edit-profile')}
            />
            <Button
              label="Public view"
              kind="soft"
              size="md"
              grow
              onPage
              onPress={() =>
                profile && router.push({ pathname: '/student/[id]', params: { id: profile.id } })
              }
            />
          </View>
        </>
      ) : null}

      <Group title="Settings">
        <Row
          icon="notifications-outline"
          label="Alerts and reminders"
          onPress={() => router.push('/alerts')}
        />
        <Row
          icon="eye-outline"
          label="What people can see"
          onPress={() => router.push('/privacy')}
        />
        <Row icon="ban-outline" label="Blocked students" onPress={() => router.push('/blocked')} />
        {isPreview ? null : (
          <Row
            icon="key-outline"
            label="Change password"
            onPress={() => router.push('/change-password')}
          />
        )}
      </Group>
      <Group title="About">
        <Row
          icon="document-text-outline"
          label="Terms of use"
          onPress={() => router.push('/legal/terms')}
        />
        <Row
          icon="lock-closed-outline"
          label="Privacy policy"
          onPress={() => router.push('/legal/privacy')}
        />
        <Row
          icon="text-outline"
          label="Typeface licence"
          onPress={() => router.push('/legal/licences')}
        />
      </Group>
      {isPreview ? null : (
        <Group>
          <Row icon="log-out-outline" label="Sign out" danger onPress={() => setLeaving(true)} />
        </Group>
      )}
      <Text variant="tiny" color="muted" align="center">
        Need help? {SUPPORT_EMAIL}
      </Text>
      <Confirm
        visible={leaving}
        title="Sign out?"
        message="Your rides and chats stay as they are. Alerts stop on this phone."
        action="Sign out"
        keep="Stay"
        busy={busy === 'out'}
        error={error}
        onClose={() => setLeaving(false)}
        onConfirm={async () => {
          if (await run('out', signOut)) router.replace('/(auth)/welcome');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ pair: { flexDirection: 'row', gap: space.sm } });
