import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { RideCard } from '@/components/ride/ride-card';
import { SafetySheet } from '@/components/ride/safety-sheet';
import { StudentCard } from '@/components/ride/student-profile';
import { Loader } from '@/components/scene/loader';
import { Button, Empty, ErrorNote, Header, Text, useLeave } from '@/components/ui';
import { firstName } from '@/lib/format';
import { loadStudentPage } from '@/lib/pages';
import { useLoad } from '@/lib/use-load';

export default function StudentScreen() {
  const router = useRouter();
  const leave = useLeave();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const [reporting, setReporting] = useState(false);
  const student = useLoad(`student ${id}`, () => loadStudentPage(id));
  const { data } = student;
  const mine = id === profile?.id;

  return (
    <Screen header={<Header title={mine ? 'How others see you' : undefined} />}>
      {student.loading ? <Loader vehicle="scooter" label="Finding them" /> : null}
      {student.error ? <ErrorNote message={student.error} onRetry={student.retry} /> : null}
      {!student.loading && !student.error && !data ? (
        <Empty
          vehicle="scooter"
          title="This profile isn’t available"
          message="They may have left, or one of you blocked the other."
          action="Go back"
          onAction={leave}
        />
      ) : null}
      {data ? (
        <>
          <StudentCard page={data} />
          {data.upcoming.length > 0 ? (
            <Text variant="heading" accessibilityRole="header">
              {mine ? 'Your posts' : `${firstName(data.person.fullName)} is going to`}
            </Text>
          ) : null}
          {data.upcoming.map((listing, index) => (
            <RideCard
              key={listing.id}
              index={index}
              record={{
                listing,
                creator: data.person,
                interestCount: 0,
                commentCount: 0,
                viewerInterested: false,
              }}
            />
          ))}
          {mine ? (
            <Button
              label="Edit profile"
              kind="soft"
              onPage
              onPress={() => router.push('/edit-profile')}
            />
          ) : (
            <Button
              label={`Report or block ${firstName(data.person.fullName)}`}
              kind="plain"
              size="md"
              onPress={() => setReporting(true)}
            />
          )}
          <SafetySheet
            person={data.person}
            visible={reporting}
            onClose={() => setReporting(false)}
            onBlocked={leave}
          />
        </>
      ) : null}
    </Screen>
  );
}
