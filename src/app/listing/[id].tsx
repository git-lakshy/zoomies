import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAlerts, useLiveReload } from '@/components/alerts/alerts-provider';
import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { AskCard } from '@/components/ride/ask-card';
import { HostTools } from '@/components/ride/host-tools';
import { Questions } from '@/components/ride/questions';
import { RequestSheet } from '@/components/ride/request-sheet';
import { highlight, RideCard } from '@/components/ride/ride-card';
import { RouteLine } from '@/components/ride/route-line';
import { SafetySheet } from '@/components/ride/safety-sheet';
import { SeatRow } from '@/components/ride/seats';
import { Loader } from '@/components/scene/loader';
import { Street } from '@/components/scene/street';
import { useDrive } from '@/components/scene/use-drive';
import {
  Button,
  Confirm,
  Empty,
  ErrorNote,
  Header,
  Icon,
  IconButton,
  PersonRow,
  Tag,
  Text,
  useLeave,
} from '@/components/ui';
import { colors, layout, radius, space } from '@/constants/theme';
import { api } from '@/lib/api';
import { clockParts, count, dayLabel, firstName, fullDay, hasLeft, money } from '@/lib/format';
import { alertAccess } from '@/lib/notify';
import { loadRide, type RidePage } from '@/lib/pages';
import { hourOf, skyAt } from '@/lib/sky';
import { useAction } from '@/lib/use-action';
import { useLoad } from '@/lib/use-load';
import type { TravelListing } from '@/types/domain';

const transport = { PERSONAL_VEHICLE: 'Own car', SHARED_CAB: 'Cab', EITHER: 'Car or cab' };

function flexWords(minutes: number): string {
  if (minutes === 0) return 'Leaves on the dot';
  return minutes >= 60 ? 'Give or take an hour' : `Give or take ${minutes} min`;
}

function closedWords(listing: TravelListing): string | null {
  if (listing.status === 'CANCELLED') return 'This ride was cancelled.';
  if (listing.status === 'COMPLETED' || hasLeft(listing)) return 'This ride has already left.';
  if (listing.status === 'FULL') return 'Every seat is taken.';
  if (listing.status === 'CLOSED') return 'The host isn’t taking more people.';
  return null;
}

const hasLeftOrClosed = (ride: RidePage | null) =>
  !ride || closedWords(ride.detail.listing) !== null;

export default function RideScreen() {
  const router = useRouter();
  const leave = useLeave();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { offer: offerAlerts } = useAlerts();
  const ride = useLoad(`ride ${id} ${profile?.id}`, () => loadRide(id, profile));
  useLiveReload(ride.reload, id);
  const { run, busy, error } = useAction();
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [canAlert, setCanAlert] = useState(false);

  const { data } = ride;
  const inside = data?.detail.membership === 'ACTIVE';

  // The cab pulls away for a moment when a seat is confirmed while you are watching.
  const [wasInside, setWasInside] = useState<boolean | null>(null);
  const [party, setParty] = useState(false);
  if (data && wasInside !== inside) {
    if (wasInside === false && inside) setParty(true);
    setWasInside(inside);
  }
  useEffect(() => {
    if (!party) return;
    const done = setTimeout(() => setParty(false), 2600);
    return () => clearTimeout(done);
  }, [party]);
  const distance = useDrive(party);

  // Asked here, where the reason is on screen, and only while the phone would still show the prompt.
  const pending = data?.detail.viewerRequest?.status === 'PENDING';
  const hosting = data?.detail.listing.creatorId === profile?.id && !hasLeftOrClosed(data);
  useEffect(() => {
    if (!pending && !hosting) return;
    alertAccess()
      .then((access) => setCanAlert(access === 'ask'))
      .catch(() => undefined);
  }, [hosting, pending]);

  if (!data) {
    return (
      <Screen header={<Header title="Ride" />}>
        {ride.loading ? <Loader vehicle="cab" label="Getting the ride" /> : null}
        {ride.error ? <ErrorNote message={ride.error} onRetry={ride.retry} /> : null}
        {!ride.loading && !ride.error ? (
          <Empty
            title="This ride is gone"
            message="The host may have taken it down."
            action="Back to the board"
            onAction={() => router.replace('/(tabs)/board')}
          />
        ) : null}
      </Screen>
    );
  }

  const { detail, riders, asks, similar, chatId } = data;
  const { listing, creator, viewerRequest } = detail;
  const me = profile?.id ?? '';
  const mine = listing.creatorId === me;
  const offer = listing.listingType === 'OFFER' ? listing : null;
  const host = firstName(creator.fullName);
  const hour = hourOf(listing.departureTime);
  const sky = skyAt(hour);
  const ink = sky.text === 'ink' ? colors.ink : colors.white;
  const { clock, period } = clockParts(listing.departureTime);
  const flag = highlight(listing);
  const over = closedWords(listing);
  const taken = offer ? offer.totalSeats - offer.seatsAvailable : 0;
  const openToAsk = !mine && !inside && !pending && !over;

  const share = () =>
    Share.share({
      message: [
        `${dayLabel(listing.departureDate)} at ${clock} ${period}: ${listing.origin} to ${listing.destination}.`,
        `${offer ? 'Driver' : 'Posted by'}: ${creator.fullName}, verified on Zoomies.`,
        listing.pickup ? `Pickup: ${listing.pickup}.` : null,
      ]
        .filter(Boolean)
        .join(' '),
    }).catch(() => undefined);

  const talk = async () => {
    let thread = '';
    const ok = await run('talk', async () => {
      thread = await api().expressInterest(listing.id);
    });
    if (ok) router.push({ pathname: '/thread/[id]', params: { id: thread } });
  };

  const footer = openToAsk ? (
    offer ? (
      <View style={styles.footer}>
        <View>
          <Text variant="title">{money(offer.share)}</Text>
          <Text variant="tiny" color="muted">
            {offer.share ? 'a seat, paid to the host' : 'no charge'}
          </Text>
        </View>
        <Button label="Ask for a seat" grow onPress={() => setAsking(true)} />
      </View>
    ) : (
      <Button label={`Talk to ${host} about sharing`} busy={busy === 'talk'} onPress={talk} />
    )
  ) : chatId ? (
    <Button
      label="Open the ride chat"
      icon="chatbubble-outline"
      onPress={() => router.push({ pathname: '/thread/[id]', params: { id: chatId } })}
    />
  ) : undefined;

  return (
    <Screen
      edges={[]}
      contentStyle={styles.content}
      footer={footer}
      refreshing={ride.refreshing}
      onRefresh={ride.refresh}
    >
      {focused ? <StatusBar style={sky.text === 'ink' ? 'dark' : 'light'} /> : null}
      <Street
        height={insets.top + 238}
        distance={distance}
        hour={hour}
        star={offer ? (offer.transportType === 'SHARED_CAB' ? 'cab' : 'car') : 'waver'}
        riders={Math.min(2, taken)}
      >
        <View style={[styles.sky, { paddingTop: insets.top + 6 }]}>
          <View style={styles.bar}>
            <IconButton
              name="arrow-back"
              label="Go back"
              fill="rgba(255,255,255,0.9)"
              onPress={leave}
            />
            <IconButton
              name="share-outline"
              label="Share this trip"
              fill="rgba(255,255,255,0.9)"
              onPress={share}
            />
          </View>
          <View style={styles.when}>
            <Text style={[styles.clock, { color: ink }]}>
              {clock}
              <Text variant="heading" style={{ color: ink }}>
                {' '}
                {period}
              </Text>
            </Text>
            <Text variant="label" style={{ color: ink }}>
              {fullDay(listing.departureDate)}
            </Text>
          </View>
        </View>
      </Street>

      <View style={styles.page}>
        {over && !inside ? (
          <View style={styles.over}>
            <Text variant="strong">{over}</Text>
          </View>
        ) : null}

        {inside ? (
          <View style={[styles.state, { backgroundColor: colors.goSoft }]}>
            <Icon name="checkmark-circle" size={26} color={colors.go} />
            <View style={styles.grow}>
              <Text variant="strong">You have a seat</Text>
              <Text variant="small" color="soft">
                Sort out the pickup in the chat. Pay {host} directly
                {offer?.share ? `, ${money(offer.share)} a seat` : ''}.
              </Text>
            </View>
          </View>
        ) : null}

        {pending && viewerRequest ? (
          <View style={styles.pending}>
            <View style={styles.stateRow}>
              <Icon name="hourglass-outline" size={24} color={colors.taxiInk} />
              <View style={styles.grow}>
                <Text variant="strong">{host} has your request</Text>
                <Text variant="small" color="soft">
                  You asked for {count(viewerRequest.passengerCount, 'seat')}. Nothing is booked
                  until {host} says yes.
                </Text>
              </View>
            </View>
            <Button
              label="Take it back"
              kind="plain"
              size="sm"
              busy={busy === 'undo'}
              onPress={async () => {
                if (await run('undo', () => api().cancelRequest(viewerRequest.id)))
                  await ride.reload();
              }}
            />
          </View>
        ) : null}
        {error ? <ErrorNote message={error} /> : null}

        {canAlert && (pending || hosting) ? (
          <View style={styles.nudge}>
            <Text variant="small" style={styles.grow}>
              {pending
                ? `Want to know the moment ${host} answers?`
                : 'Want to know when someone asks for a seat?'}
            </Text>
            <Button
              label="Turn on alerts"
              kind="ink"
              size="sm"
              onPress={() => {
                setCanAlert(false);
                void offerAlerts();
              }}
            />
          </View>
        ) : null}

        {asks.map((ask) => (
          <AskCard key={ask.id} ask={ask} onDone={ride.reload} />
        ))}

        <View style={styles.card}>
          {offer && (!flag || over) ? null : (
            <View style={styles.tags}>
              {offer ? null : (
                <Tag
                  label={`Needs ${count(listing.listingType === 'LOOKING' ? listing.travellerCount : 1, 'seat')}`}
                  tone="sign"
                />
              )}
              {flag && !over ? <Tag label={flag.label} tone={flag.tone} /> : null}
              {offer ? null : <Tag label="Not a confirmed ride" />}
            </View>
          )}
          <RouteLine from={listing.origin} to={listing.destination} pickup={listing.pickup} />
          <View style={styles.facts}>
            <Fact wide label={offer ? 'Seats' : 'Travelling'}>
              {offer ? (
                <SeatRow total={offer.totalSeats} free={offer.seatsAvailable} />
              ) : (
                <SeatRow
                  total={listing.listingType === 'LOOKING' ? listing.travellerCount : 1}
                  free={0}
                  wanted
                />
              )}
            </Fact>
            <Fact label="Vehicle">
              <Text variant="label">
                {listing.listingType === 'OFFER'
                  ? transport[listing.transportType]
                  : transport[listing.transportPreference]}
              </Text>
            </Fact>
            <Fact label={offer ? 'Each pays' : 'Can pay'}>
              <Text variant="label">
                {listing.listingType === 'OFFER'
                  ? money(listing.share)
                  : listing.budget
                    ? `About ${money(listing.budget)}`
                    : 'Open'}
              </Text>
            </Fact>
          </View>
          <View style={styles.flex}>
            <Icon name="time-outline" size={18} color={colors.inkSoft} />
            <Text variant="small" color="soft">
              {flexWords(listing.flexibilityMinutes)}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <PersonRow
            person={creator}
            size={50}
            onPress={() => router.push({ pathname: '/student/[id]', params: { id: creator.id } })}
          />
          {listing.notes ? (
            <View style={styles.quote}>
              <Text>{listing.notes}</Text>
            </View>
          ) : null}
        </View>

        {riders.length > 0 ? (
          <View style={styles.card}>
            <Text variant="heading" accessibilityRole="header">
              {mine ? 'Riding with you' : 'In the car'}
            </Text>
            {riders.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                onPress={() =>
                  router.push({ pathname: '/student/[id]', params: { id: person.id } })
                }
              />
            ))}
          </View>
        ) : null}

        {mine ? <HostTools ride={data} onDone={ride.reload} /> : null}
        {me ? <Questions ride={data} me={me} onDone={ride.reload} /> : null}

        {similar.length > 0 && !mine ? (
          <Text variant="heading" accessibilityRole="header">
            Going the same way
          </Text>
        ) : null}
        {mine ? null : similar.map((row) => <RideCard key={row.listing.id} record={row} />)}

        <View style={styles.last}>
          {inside && !hasLeft(listing) ? (
            <Button
              label="Give up my seat"
              kind="plain"
              size="md"
              onPress={() => setLeaving(true)}
            />
          ) : null}
          {mine ? null : (
            <Button
              label={`Report or block ${host}`}
              kind="plain"
              size="md"
              onPress={() => setReporting(true)}
            />
          )}
        </View>
      </View>

      {offer ? (
        <RequestSheet
          listing={offer}
          host={creator.fullName}
          visible={asking}
          onClose={() => setAsking(false)}
          onSent={() => {
            setAsking(false);
            void ride.reload();
          }}
        />
      ) : null}
      <Confirm
        visible={leaving}
        title="Give up your seat?"
        message={`The seat opens up for someone else, ${host} is told, and you leave the chat.`}
        action="Give it up"
        keep="Keep my seat"
        danger
        busy={busy === 'leave'}
        error={error}
        onClose={() => setLeaving(false)}
        onConfirm={async () => {
          if (await run('leave', () => api().leaveRide(listing.id))) {
            setLeaving(false);
            await ride.reload();
          }
        }}
      />
      <SafetySheet
        person={creator}
        listingId={listing.id}
        visible={reporting}
        onClose={() => setReporting(false)}
        onBlocked={leave}
      />
    </Screen>
  );
}

function Fact({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.fact, wide ? styles.wide : null]}>
      <Text variant="tiny" color="muted">
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 0, gap: 0 },
  sky: { paddingHorizontal: layout.gutter - 4 },
  bar: { flexDirection: 'row', justifyContent: 'space-between' },
  when: { alignItems: 'center', marginTop: -34 },
  clock: {
    fontFamily: 'AnekLatin_800ExtraBold',
    fontSize: 50,
    lineHeight: 54,
    letterSpacing: -1.6,
  },
  page: { gap: space.md, padding: layout.gutter },
  card: { gap: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: colors.card },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  facts: {
    flexDirection: 'row',
    gap: space.md,
    paddingTop: space.lg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  fact: { flex: 1, gap: 6 },
  wide: { flex: 1.5 },
  flex: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quote: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    backgroundColor: colors.well,
  },
  over: { padding: space.lg, borderRadius: radius.lg, backgroundColor: '#E2E5EB' },
  state: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.xl },
  pending: {
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.taxiSoft,
  },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  stateRow: { flexDirection: 'row', gap: space.md, marginBottom: space.xs },
  grow: { flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  last: { alignItems: 'center' },
});
