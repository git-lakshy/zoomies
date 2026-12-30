import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { ErrorNote, Group, Header, PersonRow, SwitchRow, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { ordinal } from '@/lib/format';
import { messageOf } from '@/lib/use-load';
import type { StudentProfile } from '@/types/domain';

export default function PrivacyScreen() {
  const { profile } = useAuth();
  return (
    <Screen header={<Header title="What people can see" />}>
      {profile ? <Choices profile={profile} /> : null}
    </Screen>
  );
}

function Choices({ profile }: { profile: StudentProfile }) {
  const { refreshProfile } = useAuth();
  const [course, setCourse] = useState(profile.showCourse ?? true);
  const [year, setYear] = useState(profile.showYear ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = async (nextCourse: boolean, nextYear: boolean) => {
    const before = { course, year };
    setCourse(nextCourse);
    setYear(nextYear);
    setError(null);
    try {
      await api().updateProfile(profile.id, {
        fullName: profile.fullName,
        course: profile.course ?? '',
        year: profile.year ?? null,
        bio: profile.bio ?? '',
        showCourse: nextCourse,
        showYear: nextYear,
      });
      await refreshProfile();
    } catch (caught) {
      setCourse(before.course);
      setYear(before.year);
      setError(messageOf(caught));
    }
  };

  return (
    <>
      <View style={styles.preview}>
        <Text variant="label" color="soft">
          On your posts, others see
        </Text>
        <PersonRow
          person={{
            ...profile,
            course: course ? profile.course : null,
            year: year ? profile.year : null,
          }}
          size={50}
        />
      </View>
      {error ? <ErrorNote message={error} /> : null}
      <Group>
        <SwitchRow
          icon="book-outline"
          label="Course"
          detail={profile.course ?? 'You haven’t added one'}
          value={course}
          onChange={(value) => save(value, year)}
        />
        <SwitchRow
          icon="school-outline"
          label="Year"
          detail={profile.year ? `${ordinal(profile.year)} year` : 'You haven’t added one'}
          value={year}
          onChange={(value) => save(course, value)}
        />
      </Group>
      <Text variant="small" color="soft">
        Your email is never shown to other students. Your name is always shown, because people need
        to know who they’re riding with.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
  },
});
