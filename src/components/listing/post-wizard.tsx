import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, useReducedMotion } from 'react-native-reanimated';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { PlaceSuggestions } from '@/components/listing/place-suggestions';
import { Button, Input, OptionGroup, QuantityStepper, ScreenHeader, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { dateOnlyFromOffset, formatFullDate } from '@/lib/format';
import { publishLooking, publishOffer } from '@/lib/rides';
import {
  firstError,
  validateLooking,
  validateOffer,
  type LookingDraft,
  type OfferDraft,
} from '@/lib/validation';

type Mode = 'offer' | 'looking';

const FLEX = [
  { value: '0', label: 'On time' },
  { value: '15', label: '±15 min' },
  { value: '30', label: '±30 min' },
  { value: '60', label: '±1 hour' },
];

export function PostWizard({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ origin?: string; destination?: string }>();
  const { session } = useAuth();
  const reduced = useReducedMotion();
  const offer = mode === 'offer';
  const steps = offer
    ? ['Route', 'When', 'Seats', 'Note', 'Review']
    : ['Route', 'When', 'People', 'Note', 'Review'];
  const [step, setStep] = useState(0);
  const [origin, setOrigin] = useState(
    typeof params.origin === 'string' && params.origin ? params.origin : 'DSCE Main Gate',
  );
  const [destination, setDestination] = useState(
    typeof params.destination === 'string' ? params.destination : '',
  );
  const [date, setDate] = useState(dateOnlyFromOffset(0));
  const [time, setTime] = useState('18:30');
  const [flexibility, setFlexibility] = useState('15');
  const [seats, setSeats] = useState(3);
  const [travellers, setTravellers] = useState(1);
  const [transport, setTransport] = useState<'PERSONAL_VEHICLE' | 'SHARED_CAB' | 'EITHER'>(
    'PERSONAL_VEHICLE',
  );
  const [money, setMoney] = useState('');
  const [pickup, setPickup] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const last = step === steps.length - 1;

  const draftOffer = (): OfferDraft => ({
    transport: transport === 'SHARED_CAB' ? 'SHARED_CAB' : 'PERSONAL_VEHICLE',
    origin,
    destination,
    date,
    time,
    flexibility: Number(flexibility),
    seats,
    contribution: money,
    pickup,
    notes,
  });

  const draftLooking = (): LookingDraft => ({
    transport,
    origin,
    destination,
    date,
    time,
    flexibility: Number(flexibility),
    travellers,
    budget: money,
    pickup,
    notes,
  });

  const validateCurrent = (): string | undefined => {
    const errors = offer ? validateOffer(draftOffer()) : validateLooking(draftLooking());
    if (step === 0) return errors.origin ?? errors.destination;
    if (step === 1) return errors.when;
    if (offer && step === 2) return errors.seats ?? errors.contribution;
    if (!offer && step === 2) return errors.travellers ?? errors.budget;
    if (step === 3) return errors.pickup ?? errors.notes;
    return firstError(errors);
  };

  const goNext = async () => {
    const problem = validateCurrent();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (!last) {
      setStep((current) => current + 1);
      return;
    }
    if (!session) {
      router.push('/(auth)/login');
      return;
    }
    setPosting(true);
    try {
      const id = offer ? await publishOffer(draftOffer()) : await publishLooking(draftLooking());
      router.replace({ pathname: '/listing/[id]', params: { id } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not post that ride');
    } finally {
      setPosting(false);
    }
  };

  return (
    <Screen
      scroll
      contentContainerStyle={styles.content}
      footer={
        <View style={styles.footer}>
          {error ? (
            <Text variant="caption" color="danger">
              {error}
            </Text>
          ) : null}
          <View style={styles.footerRow}>
            {step > 0 ? (
              <Button
                label="Back"
                variant="secondary"
                onPress={() => {
                  setError(null);
                  setStep((current) => current - 1);
                }}
                style={styles.back}
              />
            ) : null}
            <Button
              label={
                last
                  ? session
                    ? offer
                      ? 'Post ride'
                      : 'Post request'
                    : 'Log in to post'
                  : steps[step + 1] ?? 'Next'
              }
              variant={last ? 'highlight' : 'primary'}
              loading={posting}
              onPress={goNext}
              style={styles.next}
            />
          </View>
        </View>
      }
    >
      <ScreenHeader
        title={offer ? 'Offer a ride' : 'Looking for a ride'}
        subtitle={`${steps[step]} · ${step + 1} of ${steps.length}`}
      />
      <View style={styles.progress}>
        {steps.map((name, index) => (
          <View
            key={name}
            style={[styles.progressSegment, index <= step ? styles.progressOn : null]}
          />
        ))}
      </View>

      <Animated.View
        key={step}
        entering={reduced ? undefined : FadeInRight.duration(180)}
        exiting={reduced ? undefined : FadeOutLeft.duration(160)}
        style={styles.page}
      >
        {step === 0 ? (
          <>
            <Input label="From" value={origin} onChangeText={setOrigin} autoCapitalize="words" />
            <PlaceSuggestions query={origin} onPick={setOrigin} bleed />
            <Button
              label="Swap"
              variant="secondary"
              size="sm"
              fullWidth={false}
              onPress={() => {
                const nextOrigin = destination;
                setDestination(origin);
                setOrigin(nextOrigin);
              }}
            />
            <Input
              label="To"
              value={destination}
              onChangeText={setDestination}
              placeholder="Airport, Majestic, home"
              autoCapitalize="words"
            />
            <PlaceSuggestions query={destination} onPick={setDestination} bleed aliases />
            <OptionGroup
              label="How"
              options={
                offer
                  ? [
                      { value: 'PERSONAL_VEHICLE', label: 'My car' },
                      { value: 'SHARED_CAB', label: 'Shared cab' },
                    ]
                  : [
                      { value: 'EITHER', label: 'Either' },
                      { value: 'PERSONAL_VEHICLE', label: 'Car' },
                      { value: 'SHARED_CAB', label: 'Cab' },
                    ]
              }
              value={transport}
              onChange={setTransport}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Input label="Date" value={date} onChangeText={setDate} hint={formatFullDate(date)} />
            <Input label="Leaves" value={time} onChangeText={setTime} placeholder="18:30" />
            <OptionGroup
              label="Flex"
              options={FLEX}
              value={flexibility}
              onChange={setFlexibility}
            />
          </>
        ) : null}

        {offer && step === 2 ? (
          <>
            <QuantityStepper
              label="Seats you can spare"
              value={seats}
              onChange={setSeats}
              min={1}
              max={6}
              unit="seat"
            />
            <Input
              label="Suggested share"
              value={money}
              onChangeText={setMoney}
              placeholder="250"
              keyboardType="number-pad"
              hint="Optional. You collect it, not Zoomies."
            />
          </>
        ) : null}

        {!offer && step === 2 ? (
          <>
            <QuantityStepper
              label="Travellers"
              hint="Including you"
              value={travellers}
              onChange={setTravellers}
              min={1}
              max={6}
              unit="traveller"
            />
            <Input
              label="Budget"
              value={money}
              onChangeText={setMoney}
              placeholder="300"
              keyboardType="number-pad"
              hint="Optional. This is not a booked seat."
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Input
              label="Pickup"
              value={pickup}
              onChangeText={setPickup}
              placeholder="Security booth, main gate"
            />
            <Input
              label="Note"
              value={notes}
              onChangeText={setNotes}
              placeholder="One bag each. Leaving on time."
              multiline
            />
          </>
        ) : null}

        {last ? (
          <View style={styles.review}>
            <Text variant="h2">
              {origin.trim() || 'From'} → {destination.trim() || 'To'}
            </Text>
            <Text variant="meta">
              {formatFullDate(date)} · {time} · ±{flexibility} min
            </Text>
            <Text variant="bodySm" color="secondary">
              {offer
                ? `${seats} seats · ${transport === 'SHARED_CAB' ? 'Shared cab' : 'My car'}`
                : `${travellers} travelling · not a confirmed ride`}
            </Text>
            {notes.trim() ? (
              <Text variant="bodySm" color="secondary">
                {notes.trim()}
              </Text>
            ) : null}
            {!session ? (
              <Text variant="caption" color="muted">
                You can review this while signed out. Posting needs a college login.
              </Text>
            ) : null}
          </View>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing[2],
    paddingBottom: spacing[8],
  },
  progress: {
    flexDirection: 'row',
    gap: spacing[1],
    marginTop: spacing[3],
  },
  progressSegment: {
    flex: 1,
    height: spacing[1],
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  progressOn: {
    backgroundColor: colors.text,
  },
  page: {
    gap: spacing[4],
    marginTop: spacing[4],
  },
  spots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  review: {
    gap: spacing[2],
  },
  footer: {
    gap: spacing[2],
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  back: {
    flex: 1,
  },
  next: {
    flex: 2,
  },
});
