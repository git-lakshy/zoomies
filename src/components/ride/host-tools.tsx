import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Confirm, Text } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { firstName, hasLeft, listNames } from '@/lib/format';
import type { RidePage } from '@/lib/pages';
import { useAction } from '@/lib/use-action';
import type { ListingStatus } from '@/types/domain';

type Step = 'CLOSED' | 'CANCELLED' | 'COMPLETED';

/** What a host can do with their own post, with the consequences spelled out first. */
export function HostTools({ ride, onDone }: { ride: RidePage; onDone: () => Promise<void> }) {
  const { run, busy, error } = useAction();
  const [step, setStep] = useState<Step | null>(null);
  const { listing } = ride.detail;
  const offer = listing.listingType === 'OFFER';
  const names = listNames(ride.riders.map((person) => firstName(person.fullName)));
  const open = listing.status === 'OPEN' || listing.status === 'FULL';
  const closed = listing.status === 'CLOSED';
  const canReopen = closed && (!offer || listing.seatsAvailable > 0) && !hasLeft(listing);
  if (!open && !closed) return null;

  const set = async (status: ListingStatus) => {
    if (await run(status, () => api().setListingStatus(listing.id, status))) {
      setStep(null);
      await onDone();
    }
  };
  const words: Record<Step, { title: string; message: string; action: string; keep: string }> = {
    CLOSED: {
      title: 'Stop taking people?',
      message: offer
        ? 'Your post comes off the board and open requests are turned down. Anyone with a seat keeps it.'
        : 'Your post comes off the board. You can open it again.',
      action: 'Close it',
      keep: 'Keep it open',
    },
    CANCELLED: {
      title: offer ? 'Cancel this ride?' : 'Take this post down?',
      message: names
        ? `${names} will be told, and the chat closes. You can’t undo this.`
        : 'It comes off the board for good. You can’t undo this.',
      action: offer ? 'Cancel ride' : 'Take it down',
      keep: 'Keep it',
    },
    COMPLETED: {
      title: 'Did this ride happen?',
      message: 'It moves to your past rides and counts on your profile.',
      action: 'Yes, it’s done',
      keep: 'Not yet',
    },
  };
  const word = step ? words[step] : words.CLOSED;

  return (
    <View style={styles.card}>
      <Text variant="heading" accessibilityRole="header">
        Your post
      </Text>
      {error && !step ? (
        <Text variant="small" color="stop">
          {error}
        </Text>
      ) : null}
      {hasLeft(listing) && offer ? (
        <Button label="Mark as done" size="md" onPress={() => setStep('COMPLETED')} />
      ) : null}
      <View style={styles.pair}>
        {canReopen ? (
          <Button
            label="Open it again"
            size="md"
            grow
            busy={busy === 'OPEN'}
            onPress={() => set('OPEN')}
          />
        ) : null}
        {open ? (
          <Button label="Close post" kind="soft" size="md" grow onPress={() => setStep('CLOSED')} />
        ) : null}
        <Button
          label={offer ? 'Cancel ride' : 'Take it down'}
          kind="danger"
          size="md"
          grow
          onPress={() => setStep('CANCELLED')}
        />
      </View>
      <Confirm
        visible={step !== null}
        {...word}
        danger={step === 'CANCELLED'}
        busy={busy !== null}
        error={step ? error : null}
        onClose={() => setStep(null)}
        onConfirm={() => {
          if (step) void set(step);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.card },
  pair: { flexDirection: 'row', gap: space.sm },
});
