import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/components/auth/auth-provider';
import { Screen } from '@/components/layout/screen';
import { RideRow } from '@/components/listing/ride-row';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Input,
  LoadingState,
  OptionGroup,
  QuantityStepper,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { countLabel, departureHasPassed, formatClock, formatFullDate, formatMoney } from '@/lib/format';
import type { ListingDetail, ListingRecord } from '@/lib/map';
import {
  addComment,
  blockUser,
  cancelRequest,
  expressInterest,
  leaveRide,
  loadListing,
  reportUser,
  requestSeat,
  setListingStatus,
  suggestMatches,
  toggleInterest,
} from '@/lib/rides';
import { firstError, validateJoin, validateReport } from '@/lib/validation';
import type { ListingStatus } from '@/types/domain';

const REASONS = [
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'SPAM', label: 'Spam' },
  { value: 'SAFETY', label: 'Safety' },
  { value: 'FAKE_PROFILE', label: 'Fake profile' },
  { value: 'OTHER', label: 'Other' },
];

export function LiveListing({ id }: { id: string }) {
  const router = useRouter();
  const { session, profile } = useAuth();
  const [detail, setDetail] = useState<ListingDetail | null>(null);
  const [matches, setMatches] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seats, setSeats] = useState(1);
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('SPAM');
  const [reportNote, setReportNote] = useState('');
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    destructive: boolean;
    confirmLabel: string;
    cancelLabel: string;
    work: () => Promise<void>;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await loadListing(id);
      setDetail(next);
      if (next) {
        const suggested = await suggestMatches(id).catch(() => []);
        setMatches(suggested.slice(0, 3));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this ride');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setConfirmError(null);
    try {
      await work();
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'That did not go through';
      if (confirm) setConfirmError(message);
      else setError(message);
    } finally {
      setBusy(false);
    }
  };

  if (loading && !detail) {
    return (
      <Screen>
        <ScreenHeader title="Ride" />
        <LoadingState label="Loading the ride…" />
      </Screen>
    );
  }

  if (!detail) {
    return (
      <Screen>
        <ScreenHeader title="Ride" />
        <ErrorState
          title="Ride not available"
          message={error ?? 'It may have been removed.'}
          onRetry={load}
        />
      </Screen>
    );
  }

  const listing = detail.listing;
  const offer = listing.listingType === 'OFFER';
  const mine = profile?.id === listing.creatorId;
  const activeMember = detail.membership === 'ACTIVE';
  const pending = detail.viewerRequest?.status === 'PENDING';

  const ask = async () => {
    const problem = firstError(
      validateJoin(
        seats,
        offer && listing.listingType === 'OFFER' ? listing.seatsAvailable : seats,
        message,
      ),
    );
    if (problem) {
      setError(problem);
      return;
    }
    await run(() => requestSeat(listing.id, seats, message).then(() => undefined));
  };

  const hostStatus = async (status: ListingStatus) => {
    await run(() => setListingStatus(listing.id, status));
  };

  const askHost = (status: ListingStatus) => {
    const booked =
      offer && listing.listingType === 'OFFER' ? listing.totalSeats - listing.seatsAvailable : 0;
    if (status === 'CANCELLED') {
      setConfirmError(null);
      setConfirm({
        title: 'Cancel this ride?',
        message:
          booked > 0
            ? `${countLabel(booked, 'booked seat')} will be dropped. Those riders are notified and lose the chat. This cannot be undone.`
            : 'The post comes down. This cannot be undone.',
        destructive: true,
        confirmLabel: 'Cancel ride',
        cancelLabel: 'Keep ride',
        work: () => setListingStatus(listing.id, status),
      });
      return;
    }
    if (status === 'COMPLETED') {
      setConfirmError(null);
      setConfirm({
        title: 'Mark this ride completed?',
        message: 'This closes the ride as done. You cannot undo it.',
        destructive: true,
        confirmLabel: 'Mark completed',
        cancelLabel: 'Not yet',
        work: () => setListingStatus(listing.id, status),
      });
      return;
    }
    if (status === 'CLOSED') {
      setConfirmError(null);
      setConfirm({
        title: 'Close this ride?',
        message: 'You stop taking new people. Anyone already in stays.',
        destructive: false,
        confirmLabel: 'Close ride',
        cancelLabel: 'Keep open',
        work: () => setListingStatus(listing.id, status),
      });
      return;
    }
    void hostStatus(status);
  };

  const askLeave = () => {
    setConfirmError(null);
    setConfirm({
      title: 'Leave this ride?',
      message: 'Your seat goes back to the host, and you lose the ride chat.',
      destructive: true,
      confirmLabel: 'Leave ride',
      cancelLabel: 'Stay',
      work: () => leaveRide(listing.id),
    });
  };

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader title={offer ? 'Offer' : 'Looking'} subtitle={detail.creator.fullName} />
      <View style={styles.page}>
        <Text variant="h2">
          {listing.origin} → {listing.destination}
        </Text>
        <Text variant="meta">
          {formatFullDate(listing.departureDate)} · {formatClock(listing.departureTime)} ·{' '}
          {listing.status}
        </Text>
        <Text variant="bodySm" color="secondary">
          {offer
            ? `${listing.seatsAvailable} of ${listing.totalSeats} seats left · ${formatMoney(listing.expectedContribution)} suggested`
            : `${listing.travellerCount} travelling · budget ${formatMoney(listing.budget)}`}
        </Text>
        {!offer ? (
          <Text variant="label" color="secondary">
            Not a confirmed ride.
          </Text>
        ) : null}
        {listing.originDetail ? (
          <Text variant="bodySm" color="secondary">
            Pickup: {listing.originDetail}
          </Text>
        ) : null}
        {listing.notes ? <Text variant="body">{listing.notes}</Text> : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!profile) return;
            run(() => toggleInterest(listing.id, !detail.viewerInterested, profile.id));
          }}
          style={({ pressed }) => [styles.interest, pressed ? { opacity: 0.6 } : null]}
        >
          <Text variant="label" color={detail.viewerInterested ? 'accent' : 'secondary'}>
            {detail.viewerInterested ? 'Interested' : 'Interested?'} · {detail.interestCount}
          </Text>
        </Pressable>

        {error ? (
          <Text variant="caption" color="danger">
            {error}
          </Text>
        ) : null}

        {mine && (listing.status === 'OPEN' || listing.status === 'FULL') ? (
          <View style={styles.actions}>
            <Button
              label="Close"
              variant="secondary"
              size="sm"
              loading={busy}
              onPress={() => askHost('CLOSED')}
            />
            <Button
              label="Cancel ride"
              variant="danger"
              size="sm"
              loading={busy}
              onPress={() => askHost('CANCELLED')}
            />
            {departureHasPassed(listing.departureDate, listing.departureTime) ? (
              <Button
                label="Mark completed"
                variant="ghost"
                size="sm"
                loading={busy}
                onPress={() => askHost('COMPLETED')}
              />
            ) : null}
          </View>
        ) : null}
        {mine && listing.status === 'CLOSED' ? (
          <Button
            label={
              offer && listing.listingType === 'OFFER' && listing.seatsAvailable > 0
                ? 'Reopen'
                : 'Mark cancelled'
            }
            variant="secondary"
            loading={busy}
            onPress={() =>
              askHost(
                offer && listing.listingType === 'OFFER' && listing.seatsAvailable > 0
                  ? 'OPEN'
                  : 'CANCELLED',
              )
            }
          />
        ) : null}

        {!mine && offer && listing.status === 'OPEN' && !activeMember && !pending ? (
          <View style={styles.sheet}>
            <QuantityStepper
              label="Seats"
              value={seats}
              onChange={setSeats}
              min={1}
              max={Math.max(1, listing.listingType === 'OFFER' ? listing.seatsAvailable : 1)}
              unit="seat"
            />
            <Input
              label="Note to the host"
              value={message}
              onChangeText={setMessage}
              placeholder="One backpack."
            />
            <Button label="Request a seat" loading={busy} onPress={ask} />
          </View>
        ) : null}
        {!mine && pending && detail.viewerRequest ? (
          <Button
            label="Cancel request"
            variant="secondary"
            loading={busy}
            onPress={() => run(() => cancelRequest(detail.viewerRequest!.id))}
          />
        ) : null}
        {!mine && activeMember ? (
          <Button
            label="Leave ride"
            variant="danger"
            loading={busy}
            onPress={askLeave}
          />
        ) : null}
        {!mine && !offer && listing.status === 'OPEN' ? (
          <Button
            label="Split a cab"
            variant="secondary"
            loading={busy}
            onPress={() =>
              run(async () => {
                const thread = await expressInterest(listing.id);
                router.push({ pathname: '/thread/[id]', params: { id: thread } });
              })
            }
          />
        ) : null}
        {pending ? (
          <Text variant="caption" color="muted">
            Request pending. The host decides.
          </Text>
        ) : null}

        <Text variant="label">Replies</Text>
        {detail.comments.length === 0 ? (
          <Text variant="bodySm" color="muted">
            No replies yet.
          </Text>
        ) : (
          detail.comments.map((comment) => (
            <View key={comment.id} style={comment.parentId ? styles.reply : styles.comment}>
              <Text variant="label">{comment.authorName}</Text>
              <Text variant="bodySm">{comment.body}</Text>
            </View>
          ))
        )}
        {session && profile ? (
          <View style={styles.sheet}>
            <Input
              label="Reply"
              value={reply}
              onChangeText={setReply}
              placeholder="Still leaving at 6:30?"
            />
            <Button
              label="Reply"
              variant="secondary"
              loading={busy}
              onPress={() => {
                const body = reply.trim();
                if (!body) return;
                run(async () => {
                  await addComment(listing.id, profile.id, body);
                  setReply('');
                });
              }}
            />
          </View>
        ) : null}

        {matches.length > 0 ? (
          <View>
            <Text variant="label">On a similar route</Text>
            {matches.map((match) => (
              <RideRow
                key={match.listing.id}
                listing={match.listing}
                name={match.creator.fullName}
                score={match.score}
                onPress={() =>
                  router.push({ pathname: '/listing/[id]', params: { id: match.listing.id } })
                }
              />
            ))}
          </View>
        ) : null}

        {!mine && profile ? (
          <Pressable accessibilityRole="button" onPress={() => setReporting((open) => !open)}>
            <Text variant="caption" color="muted">
              Report or block {detail.creator.fullName}
            </Text>
          </Pressable>
        ) : null}
        {reporting && profile ? (
          <View style={styles.sheet}>
            <OptionGroup label="Reason" options={REASONS} value={reason} onChange={setReason} />
            <Input label="What happened" value={reportNote} onChangeText={setReportNote} />
            <Button
              label="Send report"
              variant="secondary"
              loading={busy}
              onPress={() => {
                const problem = firstError(validateReport(reason, reportNote));
                if (problem) {
                  setError(problem);
                  return;
                }
                run(async () => {
                  await reportUser({
                    reporterId: profile.id,
                    reportedUserId: listing.creatorId,
                    listingId: listing.id,
                    reason,
                    description: reportNote,
                  });
                  setReporting(false);
                  setReportNote('');
                });
              }}
            />
            <Button
              label="Block"
              variant="danger"
              loading={busy}
              onPress={() =>
                run(async () => {
                  await blockUser(profile.id, listing.creatorId);
                  router.back();
                })
              }
            />
          </View>
        ) : null}
      </View>
      <ConfirmDialog
        visible={confirm != null}
        title={confirm?.title ?? ''}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel ?? 'Confirm'}
        cancelLabel={confirm?.cancelLabel ?? 'Cancel'}
        destructive={confirm?.destructive}
        loading={busy}
        error={confirmError}
        onCancel={() => {
          if (!busy) {
            setConfirm(null);
            setConfirmError(null);
          }
        }}
        onConfirm={() => {
          const work = confirm?.work;
          if (!work) return;
          void run(async () => {
            await work();
            setConfirm(null);
          });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing[10],
  },
  page: {
    gap: spacing[3],
    marginTop: spacing[3],
  },
  interest: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  sheet: {
    gap: spacing[3],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  comment: {
    gap: spacing[1],
    paddingVertical: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  reply: {
    gap: spacing[1],
    marginLeft: spacing[4],
    paddingVertical: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
