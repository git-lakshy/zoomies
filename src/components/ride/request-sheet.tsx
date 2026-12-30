import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, ChipWrap, Field, Sheet, Text } from '@/components/ui';
import { space } from '@/constants/theme';
import { api } from '@/lib/api';
import { count, firstName, money } from '@/lib/format';
import { confirm } from '@/lib/haptics';
import { useAction } from '@/lib/use-action';
import { firstError, validateJoin } from '@/lib/validation';
import type { OfferListing } from '@/types/domain';

import { SeatMap } from './seats';

const NOTES = [
  'One cabin bag',
  'One big suitcase',
  'I’ll be there early',
  'First time, a bit nervous',
];

/** Two things to ask for a seat: how many, and a word to the host. */
export function RequestSheet({
  listing,
  host,
  visible,
  onClose,
  onSent,
}: {
  listing: OfferListing;
  host: string;
  visible: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const { run, busy, error, setError } = useAction();
  const [seats, setSeats] = useState(1);
  const [note, setNote] = useState('');
  const name = firstName(host);
  const total = listing.share ? listing.share * seats : 0;

  const send = async () => {
    const problem = firstError(validateJoin(seats, listing.seatsAvailable, note));
    if (problem) {
      setError(problem);
      return;
    }
    if (await run('send', () => api().requestSeat(listing.id, seats, note.trim()))) {
      confirm();
      onSent();
    }
  };

  return (
    <Sheet
      visible={visible}
      title="How many seats?"
      onClose={onClose}
      footer={
        <>
          {error ? (
            <Text variant="small" color="stop" align="center">
              {error}
            </Text>
          ) : null}
          <Button
            label={seats > 1 ? `Ask for ${count(seats, 'seat')}` : 'Ask for a seat'}
            busy={busy === 'send'}
            onPress={send}
          />
        </>
      }
    >
      <SeatMap
        total={listing.totalSeats}
        taken={listing.totalSeats - listing.seatsAvailable}
        picked={seats}
        onPick={(next) => setSeats(Math.min(listing.seatsAvailable, Math.max(1, next)))}
        min={1}
        cab={listing.transportType === 'SHARED_CAB'}
        driver={name}
      />
      <Text variant="small" color="soft" align="center">
        {total
          ? `${count(seats, 'seat')}, ${money(total)} in all. You pay ${name} directly.`
          : `${count(seats, 'seat')}, no charge.`}{' '}
        Who sits where is up to you lot.
      </Text>
      <View style={styles.note}>
        <Field
          label={`Tell ${name} something useful`}
          value={note}
          onChangeText={setNote}
          placeholder="Bags, where you will wait"
          maxLength={500}
          multiline
          onCard
        />
        <ChipWrap>
          {NOTES.map((line) => (
            <Chip
              key={line}
              label={line}
              quiet
              selected={note.includes(line)}
              onPress={() =>
                setNote((old) =>
                  old.includes(line)
                    ? old
                        .replace(line, '')
                        .replace(/^[.\s]+|[.\s]+$/g, '')
                        .replace(/\.\s*\./g, '.')
                    : old.trim()
                      ? `${old.trim().replace(/\.$/, '')}. ${line}`
                      : line,
                )
              }
            />
          ))}
        </ChipWrap>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ note: { gap: space.md } });
