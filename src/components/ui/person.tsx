import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/constants/theme';
import { studyLine } from '@/lib/format';
import type { StudentProfile } from '@/types/domain';

import { Avatar } from './avatar';
import { Icon } from './icon';
import { Tap } from './tap';
import { Text } from './text';

/** A name with its college tick. The tick means the college email was confirmed. */
export function VerifiedName({
  name,
  verified = true,
  variant = 'label',
}: {
  name: string;
  verified?: boolean;
  variant?: 'label' | 'strong' | 'heading' | 'title';
}) {
  return (
    <View style={styles.nameRow}>
      <Text variant={variant} numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      {verified ? (
        <Icon
          name="checkmark-circle"
          size={variant === 'title' ? 24 : variant === 'heading' ? 20 : 16}
          color={colors.sign}
        />
      ) : null}
    </View>
  );
}

/** Face, name, course and year. Opens the profile when `onPress` is set. */
export function PersonRow({
  person,
  detail,
  size = 44,
  onPress,
}: {
  person: StudentProfile;
  detail?: string;
  size?: number;
  onPress?: () => void;
}) {
  const line = detail ?? studyLine(person);
  const body = (
    <>
      <Avatar name={person.fullName} uri={person.avatarUrl} size={size} />
      <View style={styles.copy}>
        <VerifiedName
          name={person.fullName}
          verified={person.verificationStatus === 'VERIFIED'}
          variant={size > 40 ? 'strong' : 'label'}
        />
        {line ? (
          <Text variant="tiny" color="muted" numberOfLines={1}>
            {line}
          </Text>
        ) : null}
      </View>
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Tap
      accessibilityLabel={`${person.fullName}, open profile`}
      onPress={onPress}
      style={styles.row}
    >
      {body}
      <Icon name="chevron-forward" size={18} color={colors.inkMuted} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minWidth: 0 },
  name: { flexShrink: 1 },
});
