import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { DayStrip } from '@/components/ride/day-strip';
import { RideCard } from '@/components/ride/ride-card';
import { SeatMap, SeatRow } from '@/components/ride/seats';
import { TimeRoad } from '@/components/ride/time-road';
import {
  Button,
  Chip,
  ChipRow,
  ChipWrap,
  Field,
  Header,
  Segmented,
  Stepper,
  Text,
  useLeave,
} from '@/components/ui';
import { colors, layout, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { dateOnly, dateOnlyFromOffset, shortDate } from '@/lib/format';
import { confirm } from '@/lib/haptics';
import { HOME_BASE } from '@/lib/search';
import { useAction } from '@/lib/use-action';
import {
  firstError,
  validateDeparture,
  validateLooking,
  validateOffer,
  validateRoute,
  type LookingDraft,
  type OfferDraft,
} from '@/lib/validation';
import type { TransportPreference, TravelListing } from '@/types/domain';

import { PlaceForm } from './place-form';
import { StepRoad } from './step-road';

const flexes = [
  { value: '0', label: 'On the dot' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
] as const;
const offerBy = [
  { value: 'PERSONAL_VEHICLE', label: 'My own car' },
  { value: 'SHARED_CAB', label: 'A cab' },
] as const;
const lookingBy = [
  { value: 'EITHER', label: 'Either' },
  { value: 'PERSONAL_VEHICLE', label: 'Own car' },
  { value: 'SHARED_CAB', label: 'Cab' },
] as const;
const shares = [0, 50, 100, 200, 300];
const offerNotes = [
  'One bag each',
  'Space for big suitcases',
  'I leave on time',
  'Not waiting for anyone',
];
const lookingNotes = [
  'One cabin bag',
  'One big suitcase',
  'Happy to split a cab',
  'Can leave earlier',
];
const STEPS = 4;

/** The picker moves in quarters, so a ride posted again at 18:20 starts at 18:15. */
function toQuarter(time: string): string {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return `${String(hour).padStart(2, '0')}:${String(Math.floor(minute / 15) * 15).padStart(2, '0')}`;
}

/** An hour from now on a quarter, so the picker never opens on a time that has gone. */
function nextSlot(): { date: string; time: string } {
  const when = new Date(Date.now() + 60 * 60_000);
  when.setMinutes(Math.ceil(when.getMinutes() / 15) * 15, 0, 0);
  const time = `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
  return { date: dateOnly(when), time };
}

/** Posting a ride or asking for one: where, when, how many, then a look at the finished post. */
export function PostFlow({ mode }: { mode: 'offer' | 'looking' }) {
  const router = useRouter();
  const leave = useLeave();
  const still = useReducedMotion();
  const { profile } = useAuth();
  const { run, busy, error, setError } = useAction();
  const params = useLocalSearchParams<{
    origin?: string;
    destination?: string;
    date?: string;
    time?: string;
    cab?: string;
  }>();
  const offering = mode === 'offer';
  const slot = useState(nextSlot)[0];

  const [step, setStep] = useState(params.destination && params.origin ? 1 : 0);
  const [route, setRoute] = useState({
    origin: params.origin || HOME_BASE,
    destination: params.destination ?? '',
  });
  const [date, setDate] = useState(
    params.date && params.date >= dateOnlyFromOffset(0) ? params.date : slot.date,
  );
  const [time, setTime] = useState(params.time ? toQuarter(params.time) : slot.time);
  const [flex, setFlex] = useState<(typeof flexes)[number]['value']>('15');
  const [transport, setTransport] = useState<TransportPreference>(
    params.cab ? 'SHARED_CAB' : offering ? 'PERSONAL_VEHICLE' : 'EITHER',
  );
  const [seats, setSeats] = useState(offering ? 3 : 1);
  const [bigCar, setBigCar] = useState(false);
  const [amount, setAmount] = useState(offering ? 100 : 0);
  const [pickup, setPickup] = useState('');
  const [notes, setNotes] = useState('');

  const shared = { ...route, date, time, flexibility: Number(flex), pickup, notes };
  const offerDraft: OfferDraft = {
    ...shared,
    transport: transport === 'SHARED_CAB' ? 'SHARED_CAB' : 'PERSONAL_VEHICLE',
    seats,
    contribution: amount ? String(amount) : '',
  };
  const lookingDraft: LookingDraft = {
    ...shared,
    transport,
    travellers: seats,
    budget: amount ? String(amount) : '',
  };

  const back = () => {
    setError(null);
    if (step === 0) leave();
    else setStep(step - 1);
  };
  // Android back goes one step back instead of dropping the whole post.
  useBack(step > 0, back);

  const next = async (from = route) => {
    const place = validateRoute(from.origin, from.destination);
    const problems = [
      place.origin ?? place.destination,
      validateDeparture(date, time),
      undefined,
      firstError(offering ? validateOffer(offerDraft) : validateLooking(lookingDraft)),
    ];
    const problem = problems[step];
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (step < STEPS - 1) {
      setStep(step + 1);
      return;
    }
    let id = '';
    const ok = await run('post', async () => {
      id = offering
        ? await api().publishOffer(offerDraft)
        : await api().publishLooking(lookingDraft);
    });
    if (!ok) return;
    confirm();
    router.replace({ pathname: '/listing/[id]', params: { id } });
  };

  const draft = {
    id: 'draft',
    creatorId: profile?.id ?? '',
    collegeId: '',
    origin: route.origin,
    destination: route.destination,
    departureDate: date,
    departureTime: time,
    flexibilityMinutes: Number(flex),
    pickup: pickup || null,
    notes: notes || null,
    status: 'OPEN',
    createdAt: '',
    ...(offering
      ? {
          listingType: 'OFFER',
          transportType: offerDraft.transport,
          totalSeats: seats,
          seatsAvailable: seats,
          share: amount || null,
        }
      : {
          listingType: 'LOOKING',
          transportPreference: transport,
          travellerCount: seats,
          budget: amount || null,
        }),
  } as TravelListing;

  const titles = offering
    ? [
        'Where are you going?',
        'When do you leave?',
        'How many seats are free?',
        'Check it and post',
      ]
    : [
        'Where do you need to go?',
        'When do you want to leave?',
        'How many of you?',
        'Check it and post',
      ];

  const addNote = (line: string) =>
    setNotes((old) =>
      old.includes(line) ? old : old.trim() ? `${old.trim().replace(/\.$/, '')}. ${line}` : line,
    );

  return (
    <Screen
      header={
        <Header
          icon={step === 0 ? 'close' : 'arrow-back'}
          title={offering ? 'I have seats' : 'I need a seat'}
          onBack={back}
        />
      }
      footer={
        <View style={styles.footer}>
          {error ? (
            <Text variant="small" color="stop" align="center" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button
            label={step === STEPS - 1 ? (offering ? 'Post this ride' : 'Post it') : 'Next'}
            busy={busy === 'post'}
            onPress={() => next()}
          />
        </View>
      }
    >
      <StepRoad
        step={step}
        steps={STEPS}
        vehicle={offering ? (transport === 'SHARED_CAB' ? 'cab' : 'car') : 'waver'}
      />
      <Animated.View
        key={step}
        entering={still ? undefined : FadeIn.duration(200)}
        style={styles.step}
      >
        <Text variant="title" accessibilityRole="header">
          {titles[step]}
        </Text>

        {step === 0 ? (
          <PlaceForm
            value={route}
            onChange={(value) => {
              setRoute(value);
              setError(null);
            }}
            onDone={(value) => void next(value)}
          />
        ) : null}

        {step === 1 ? (
          <>
            <DayStrip
              value={date}
              onChange={(value) => {
                setDate(value);
                setError(null);
              }}
            />
            <View style={styles.bleed}>
              <TimeRoad
                value={time}
                onChange={(value) => {
                  setTime(value);
                  setError(null);
                }}
              />
            </View>
            <Text variant="small" color="soft" align="center">
              Drag the road to change the time. {shortDate(date)}
            </Text>
            <View style={styles.block}>
              <Text variant="strong">
                {offering ? 'Can you wait a little?' : 'How flexible are you?'}
              </Text>
              <Segmented options={flexes} value={flex} onChange={setFlex} onPage />
            </View>
          </>
        ) : null}

        {step === 2 && offering ? (
          <>
            <Segmented
              options={offerBy}
              value={transport === 'SHARED_CAB' ? 'SHARED_CAB' : 'PERSONAL_VEHICLE'}
              onChange={setTransport}
              onPage
            />
            <View style={styles.card}>
              <SeatMap
                total={bigCar ? 6 : 4}
                picked={seats}
                onPick={(value) => setSeats(Math.min(bigCar ? 6 : 4, Math.max(1, value)))}
                min={1}
                cab={transport === 'SHARED_CAB'}
                driver={transport === 'SHARED_CAB' ? 'Driver' : 'You'}
              />
              <View style={styles.between}>
                <Text variant="strong">
                  {seats === 1 ? '1 seat to give' : `${seats} seats to give`}
                </Text>
                <Chip
                  label="Bigger car"
                  quiet
                  selected={bigCar}
                  onPress={() => {
                    if (bigCar) setSeats(Math.min(4, seats));
                    setBigCar(!bigCar);
                  }}
                />
              </View>
            </View>
            <View style={styles.card}>
              <View style={styles.between}>
                <View style={styles.grow}>
                  <Text variant="strong">Each person pays</Text>
                  <Text variant="tiny" color="muted">
                    Split fuel and toll, or the cab fare. Don’t add a profit.
                  </Text>
                </View>
                <Stepper
                  value={amount}
                  onChange={setAmount}
                  min={0}
                  max={5000}
                  step={10}
                  prefix="₹"
                  noun="rupees"
                />
              </View>
              <ChipRow inset={space.lg}>
                {shares.map((value) => (
                  <Chip
                    key={value}
                    quiet
                    label={value ? `₹${value}` : 'Free'}
                    selected={amount === value}
                    onPress={() => setAmount(value)}
                  />
                ))}
              </ChipRow>
            </View>
          </>
        ) : null}

        {step === 2 && !offering ? (
          <>
            <View style={styles.card}>
              <View style={styles.between}>
                <SeatRow total={seats} free={0} wanted />
                <Stepper value={seats} onChange={setSeats} max={6} noun="people" />
              </View>
            </View>
            <View style={styles.block}>
              <Text variant="strong">What works for you?</Text>
              <Segmented options={lookingBy} value={transport} onChange={setTransport} onPage />
            </View>
            <View style={styles.card}>
              <View style={styles.between}>
                <View style={styles.grow}>
                  <Text variant="strong">Most you can pay each</Text>
                  <Text variant="tiny" color="muted">
                    Optional. It helps hosts decide.
                  </Text>
                </View>
                <Stepper
                  value={amount}
                  onChange={setAmount}
                  min={0}
                  max={5000}
                  step={50}
                  prefix="₹"
                  noun="rupees"
                />
              </View>
              <ChipRow inset={space.lg}>
                {shares.map((value) => (
                  <Chip
                    key={value}
                    quiet
                    label={value ? `₹${value}` : 'Not sure yet'}
                    selected={amount === value}
                    onPress={() => setAmount(value)}
                  />
                ))}
              </ChipRow>
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            {profile ? (
              <View pointerEvents="none">
                <RideCard
                  record={{
                    listing: draft,
                    creator: profile,
                    interestCount: 0,
                    commentCount: 0,
                    viewerInterested: false,
                  }}
                />
              </View>
            ) : null}
            <Field
              label="Exact pickup spot"
              value={pickup}
              onChangeText={setPickup}
              placeholder="Security booth, main gate"
              maxLength={500}
              hint="A public spot people can find. Not your home address."
            />
            <Field
              label="Anything they should know? (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder={
                offering ? 'Bags, music, stops on the way' : 'Bags, who you’re travelling with'
              }
              multiline
              maxLength={1000}
            />
            <ChipWrap>
              {(offering ? offerNotes : lookingNotes).map((line) => (
                <Chip
                  key={line}
                  label={line}
                  selected={notes.includes(line)}
                  onPress={() => addNote(line)}
                />
              ))}
            </ChipWrap>
            <Text variant="small" color="soft">
              {offering
                ? 'People ask, you decide. You can close or cancel the ride later.'
                : 'This is a request, not a booking. Hosts and other riders can write to you.'}
            </Text>
          </>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

/** Android's back button, while `on`. */
function useBack(on: boolean, back: () => void) {
  useEffect(() => {
    if (!on) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
}

const styles = StyleSheet.create({
  step: { gap: space.lg },
  bleed: { marginHorizontal: -layout.gutter },
  block: { gap: space.md },
  card: { gap: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.card },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  grow: { flex: 1 },
  footer: { gap: space.sm },
});
