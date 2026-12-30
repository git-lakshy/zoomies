import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, PersonRow, Text } from '@/components/ui';
import { shortPlace } from '@/constants/places';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { count, dayLabel, firstName, studyLine } from '@/lib/format';
import { confirm } from '@/lib/haptics';
import type { Ask } from '@/lib/pages';
import { useAction } from '@/lib/use-action';

/** Someone wants a seat: who they are, what they said, yes or no. */
export function AskCard({
  ask,
  showRide = false,
  onDone,
}: {
  ask: Ask;
  showRide?: boolean;
  onDone: () => void;
}) {
  const router = useRouter();
  const { run, busy, error } = useAction();
  const [answered, setAnswered] = useState(false);
  const free = ask.listing.listingType === 'OFFER' ? ask.listing.seatsAvailable : 0;
  const after = free - ask.passengerCount;

  const answer = async (yes: boolean) => {
    const ok = await run(yes ? 'yes' : 'no', () => api().respondToRequest(ask.id, yes));
    if (!ok) return;
    if (yes) confirm();
    setAnswered(true);
    onDone();
  };

  return (
    <View style={styles.card}>
      <PersonRow
        person={ask.person}
        detail={studyLine(ask.person)}
        onPress={() => router.push({ pathname: '/student/[id]', params: { id: ask.requesterId } })}
      />
      <Text variant="small">
        Wants <Text variant="label">{count(ask.passengerCount, 'seat')}</Text>
        {showRide
          ? ` to ${shortPlace(ask.listing.destination)}, ${dayLabel(ask.listing.departureDate).toLowerCase()}`
          : after === 0
            ? '. That’s your last free seat.'
            : after > 0
              ? `. You’d have ${after} left.`
              : ''}
      </Text>
      {ask.message ? (
        <View style={styles.quote}>
          <Text variant="small">{ask.message}</Text>
        </View>
      ) : null}
      {error ? (
        <Text variant="tiny" color="stop">
          {error}
        </Text>
      ) : null}
      <View style={styles.pair}>
        <Button
          label="Say no"
          kind="soft"
          size="md"
          grow
          busy={busy === 'no'}
          disabled={answered || busy === 'yes'}
          accessibilityLabel={`Say no to ${firstName(ask.person.fullName)}`}
          onPress={() => answer(false)}
        />
        <Button
          label="Give seat"
          size="md"
          grow
          busy={busy === 'yes'}
          disabled={answered || busy === 'no' || after < 0}
          accessibilityLabel={`Give ${firstName(ask.person.fullName)} the seat`}
          onPress={() => answer(true)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.card },
  quote: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    backgroundColor: colors.well,
  },
  pair: { flexDirection: 'row', gap: space.sm },
});
