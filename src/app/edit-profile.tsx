import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { Loader } from '@/components/scene/loader';
import {
  Avatar,
  Button,
  Chip,
  ChipRow,
  ChipWrap,
  ErrorNote,
  Field,
  Header,
  Text,
  useLeave,
} from '@/components/ui';
import { space } from '@/constants/theme';
import { api } from '@/lib/api';
import { ordinal } from '@/lib/format';
import { useAction } from '@/lib/use-action';
import { validateProfileEdit } from '@/lib/validation';
import type { StudentProfile } from '@/types/domain';

const COURSES = [
  'Computer Science',
  'Information Science',
  'AI and ML',
  'Electronics',
  'Electrical',
  'Mechanical',
  'Civil',
  'Biotechnology',
];
const YEARS = [1, 2, 3, 4, 5];
const BIO = 500;

export default function EditProfileScreen() {
  const { profile } = useAuth();
  if (!profile) {
    return (
      <Screen header={<Header title="Edit profile" />}>
        <Loader vehicle="scooter" label="Getting your profile" />
      </Screen>
    );
  }
  return <Form profile={profile} />;
}

function Form({ profile }: { profile: StudentProfile }) {
  const leave = useLeave();
  const { refreshProfile } = useAuth();
  const { run, busy, error } = useAction();
  const [name, setName] = useState(profile.fullName);
  const [course, setCourse] = useState(profile.course ?? '');
  const [year, setYear] = useState(profile.year ?? null);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [tried, setTried] = useState(false);
  const problems = validateProfileEdit({
    fullName: name,
    course,
    year: year ? String(year) : '',
    bio,
  });

  const save = async () => {
    setTried(true);
    if (Object.values(problems).some(Boolean)) return;
    const ok = await run('save', async () => {
      await api().updateProfile(profile.id, {
        fullName: name.trim(),
        course: course.trim(),
        year,
        bio: bio.trim(),
        showCourse: profile.showCourse ?? true,
        showYear: profile.showYear ?? true,
      });
      await refreshProfile();
    });
    if (ok) leave();
  };

  return (
    <Screen
      header={<Header title="Edit profile" icon="close" />}
      footer={<Button label="Save" busy={busy === 'save'} onPress={save} />}
    >
      <View style={styles.face}>
        <Avatar name={name} uri={profile.avatarUrl} size={84} />
      </View>
      {error ? <ErrorNote message={error} /> : null}
      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={120}
        error={tried ? problems.fullName : undefined}
      />
      <View style={styles.block}>
        <Field
          label="Course"
          value={course}
          onChangeText={setCourse}
          placeholder="What are you studying?"
          maxLength={120}
          error={tried ? problems.course : undefined}
        />
        <ChipRow>
          {COURSES.map((one) => (
            <Chip
              key={one}
              label={one}
              selected={course === one}
              onPress={() => setCourse(course === one ? '' : one)}
            />
          ))}
        </ChipRow>
      </View>
      <View style={styles.block}>
        <Text variant="label">Year</Text>
        <ChipWrap>
          {YEARS.map((one) => (
            <Chip
              key={one}
              label={ordinal(one)}
              selected={year === one}
              onPress={() => setYear(year === one ? null : one)}
            />
          ))}
        </ChipWrap>
      </View>
      <Field
        label="About you"
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={BIO}
        placeholder="Where you usually go, how you travel, what is on the stereo"
        hint={
          bio.length > BIO - 100
            ? `${BIO - bio.length} characters left`
            : 'People read this before they share a car with you.'
        }
        error={tried ? problems.bio : undefined}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ face: { alignItems: 'center' }, block: { gap: space.md } });
