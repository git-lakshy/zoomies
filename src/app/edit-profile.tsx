import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { Button, Input, LoadingState, ScreenHeader, Text } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { updateProfile } from '@/lib/rides';
import { firstError, validateProfileEdit } from '@/lib/validation';
import type { StudentProfile } from '@/types/domain';

export default function EditProfileScreen() {
  const { profile } = useAuth();
  if (!profile) {
    return (
      <Screen>
        <ScreenHeader title="Edit profile" />
        <LoadingState label="Loading your profile…" />
      </Screen>
    );
  }
  return <EditForm profile={profile} />;
}

function EditForm({ profile }: { profile: StudentProfile }) {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.fullName);
  const [course, setCourse] = useState(profile.course ?? '');
  const [year, setYear] = useState(profile.year ? String(profile.year) : '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const problem = firstError(validateProfileEdit({ fullName, course, year, bio }));
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateProfile({
        fullName,
        course,
        year: year.trim() ? Number(year) : null,
        bio,
        avatarUrl: profile?.avatarUrl ?? '',
        showCourse: profile?.showCourse ?? true,
        showYear: profile?.showYear ?? true,
      });
      await refreshProfile();
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll footer={<Button label="Save" loading={saving} onPress={save} />}>
      <ScreenHeader title="Edit profile" />
      <View style={styles.form}>
        <Input label="Name" value={fullName} onChangeText={setFullName} />
        <Input label="Course" value={course} onChangeText={setCourse} />
        <Input label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
        <Input
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          placeholder="Airport runs. One bag."
        />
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
    paddingBottom: spacing[6],
  },
});
