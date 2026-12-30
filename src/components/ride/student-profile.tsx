import { StyleSheet, View } from 'react-native';

import { Avatar, Icon, Text, VerifiedName, type IconName } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { studyLine } from '@/lib/format';
import type { StudentPage } from '@/lib/pages';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function since(iso: string): string {
  const date = new Date(iso);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Who someone is, and what their own rides say about them. */
export function StudentCard({ page }: { page: StudentPage }) {
  const { person, hosted, seatsShared, usual } = page;
  const study = studyLine(person);
  return (
    <View style={styles.card}>
      <Avatar name={person.fullName} uri={person.avatarUrl} size={92} />
      <View style={styles.who}>
        <VerifiedName
          name={person.fullName}
          verified={person.verificationStatus === 'VERIFIED'}
          variant="title"
        />
        {study ? <Text color="soft">{study}</Text> : null}
      </View>
      {person.bio ? (
        <Text align="center" style={styles.bio}>
          {person.bio}
        </Text>
      ) : null}
      {hosted > 0 ? (
        <View style={styles.numbers}>
          <Figure value={hosted} label={hosted === 1 ? 'ride hosted' : 'rides hosted'} />
          <View style={styles.rule} />
          <Figure value={seatsShared} label={seatsShared === 1 ? 'seat shared' : 'seats shared'} />
        </View>
      ) : null}
      <View style={styles.facts}>
        {person.verificationStatus === 'VERIFIED' ? (
          <Fact icon="mail-open-outline" text="College email confirmed" />
        ) : null}
        {usual ? (
          <Fact icon="navigate-outline" text={`Usually heads to ${shortPlace(usual)}`} />
        ) : null}
        {hosted === 0 ? <Fact icon="leaf-outline" text="New here, no rides hosted yet" /> : null}
        <Fact icon="calendar-outline" text={`Here since ${since(person.createdAt)}`} />
      </View>
    </View>
  );
}

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.figure}>
      <Text variant="title">{value}</Text>
      <Text variant="tiny" color="muted">
        {label}
      </Text>
    </View>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={19} color={colors.inkSoft} />
      <Text variant="small" style={styles.factText}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
  },
  who: { alignItems: 'center', maxWidth: '100%' },
  bio: { maxWidth: 320 },
  numbers: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  figure: { flex: 1, alignItems: 'center' },
  rule: { width: 1, backgroundColor: colors.line },
  facts: { alignSelf: 'stretch', gap: 10 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  factText: { flex: 1 },
});
