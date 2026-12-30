import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Button, Chip, ChipWrap, Field, Icon, Sheet, Text } from '@/components/ui';
import { colors, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { firstName } from '@/lib/format';
import { useAction } from '@/lib/use-action';
import type { StudentProfile } from '@/types/domain';

const reasons = [
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'SAFETY', label: 'I felt unsafe' },
  { value: 'FAKE_PROFILE', label: 'Not who they say' },
  { value: 'SPAM', label: 'Spam' },
  { value: 'OTHER', label: 'Something else' },
];

/** Report or block. Reachable from every profile, ride and chat. */
export function SafetySheet({
  person,
  listingId,
  visible,
  onClose,
  onBlocked,
}: {
  person: StudentProfile;
  listingId?: string;
  visible: boolean;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const { profile } = useAuth();
  const { run, busy, error, setError } = useAction();
  const [reason, setReason] = useState('');
  const [story, setStory] = useState('');
  const [sent, setSent] = useState(false);
  const name = firstName(person.fullName);
  if (!profile) return null;

  const report = async () => {
    if (!reason) {
      setError('Pick what happened first.');
      return;
    }
    const ok = await run('report', () =>
      api().reportUser({
        reporterId: profile.id,
        reportedUserId: person.id,
        listingId,
        reason,
        description: story,
      }),
    );
    if (ok) setSent(true);
  };
  const block = async () => {
    if (await run('block', () => api().blockUser(profile.id, person.id))) onBlocked();
  };

  return (
    <Sheet
      visible={visible}
      title={sent ? 'Report sent' : `Report or block ${name}`}
      onClose={onClose}
    >
      {sent ? (
        <View style={styles.sent}>
          <Icon name="checkmark-circle" size={26} color={colors.go} />
          <Text color="soft" style={styles.grow}>
            Thank you for telling us. {name} is not told who reported them.
          </Text>
        </View>
      ) : (
        <>
          <ChipWrap>
            {reasons.map((one) => (
              <Chip
                key={one.value}
                label={one.label}
                quiet
                selected={reason === one.value}
                onPress={() => {
                  setReason(one.value);
                  setError(null);
                }}
              />
            ))}
          </ChipWrap>
          <Field
            label="What happened? (optional)"
            value={story}
            onChangeText={setStory}
            multiline
            onCard
            maxLength={1000}
            placeholder="Anything that helps us look into it"
          />
          <Button label="Send report" kind="soft" busy={busy === 'report'} onPress={report} />
        </>
      )}
      {error ? (
        <Text variant="small" color="stop">
          {error}
        </Text>
      ) : null}
      <View style={styles.block}>
        <Text variant="small" color="soft">
          Blocking hides you from each other: posts, search, questions and chats. {name} is not
          told.
        </Text>
        <Button label={`Block ${name}`} kind="danger" busy={busy === 'block'} onPress={block} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sent: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grow: { flex: 1 },
  block: { gap: space.md, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.line },
});
