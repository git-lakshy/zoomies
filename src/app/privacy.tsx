import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { ScreenHeader, Text, ToggleRow } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { updateProfile } from '@/lib/rides';
import type { StudentProfile } from '@/types/domain';

export default function PrivacyScreen() {
  const { profile } = useAuth();
  if (!profile) {
    return (
      <Screen>
        <ScreenHeader title="Privacy" />
        <Text variant="bodySm" color="secondary">
          Log in to change this.
        </Text>
      </Screen>
    );
  }
  return <PrivacyForm profile={profile} />;
}

function PrivacyForm({ profile }: { profile: StudentProfile }) {
  const { refreshProfile } = useAuth();
  const [showCourse, setShowCourse] = useState(profile.showCourse ?? true);
  const [showYear, setShowYear] = useState(profile.showYear ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = async (nextCourse: boolean, nextYear: boolean) => {
    setShowCourse(nextCourse);
    setShowYear(nextYear);
    setError(null);
    try {
      await updateProfile({
        fullName: profile.fullName,
        course: profile.course ?? '',
        year: profile.year ?? null,
        bio: profile.bio ?? '',
        avatarUrl: profile.avatarUrl ?? '',
        showCourse: nextCourse,
        showYear: nextYear,
      });
      await refreshProfile();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update privacy');
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Privacy" subtitle="Other students on your college board" />
      <View style={styles.form}>
        <ToggleRow
          label="Show course"
          description="On your ride posts."
          value={showCourse}
          onValueChange={(value) => save(value, showYear)}
        />
        <ToggleRow
          label="Show year"
          description="1st year, 4th year, and so on."
          value={showYear}
          onValueChange={(value) => save(showCourse, value)}
        />
        <Text variant="bodySm" color="secondary">
          Your email stays on your own profile. Blocks hide you both ways: listings, search, chat,
          and replies.
        </Text>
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
