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
import {
  countLabel,
  departureHasPassed,
  formatClock,
  formatFullDate,
  formatMoney,
  statusWord,
} from '@/lib/format';
import type { ListingDetail, ListingRecord } from '@/lib/map';
import {
  addComment,
  blockUser,
  cancelRequest,
  expressInterest,
  leaveRide,
  loadActiveMemberNames,
  loadListing,
  loadStudents,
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
  const [authors, setAuthors] = useState<
    Record<string, { course: string | null; year: number | null }>
  >({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await loadListing(id);
      setDetail(next);
      if (next) {
        const suggested = await suggestMatches(id).catch(() => []);
        setMatches(suggested.slice(0, 3));
        const writerIds = [...new Set(next.comments.map((comment) => comment.authorId))];
        const writers = writerIds.length > 0 ? await loadStudents(writerIds).catch(() => []) : [];
        setAuthors(
          Object.fromEntries(
            writers.map((writer) => [
              writer.id,
              { course: writer.course ?? null, year: writer.year ?? null },
            ]),
          ),
        );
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
      <Screen header={<ScreenHeader title="Ride" tone="brand" />}>
        <LoadingState label="Loading the ride…" />
      </Screen>
    );
  }

  if (!detail) {
    return (
      <Screen header={<ScreenHeader title="Ride" tone="brand" />}>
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
      void (async () => {
        let names: string[] = [];
        try {
          names = await loadActiveMemberNames(listing.id);
        } catch {
          names = [];
        }
        const named =
          names.length === 1
            ? `${names[0]} has a confirmed seat. They are notified and lose the chat. This cannot be undone.`
            : names.length > 1
              ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} have confirmed seats. They are notified and lose the chat. This cannot be undone.`
              : booked > 0
                ? `${countLabel(booked, 'booked seat')} will be dropped. Those riders are notified and lose the chat. This cannot be undone.`
                : 'The post comes down. This cannot be undone.';
        setConfirmError(null);
        setConfirm({
          title: 'Cancel this ride?',
          message: named,
          destructive: true,
          confirmLabel: 'Cancel ride',
          cancelLabel: 'Keep ride',
          work: () => setListingStatus(listing.id, status),
        });
      })();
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

  const canRequest = !mine && offer && listing.status === 'OPEN' && !activeMember && !pending;
  const car = offer
    ? listing.transportType === 'SHARED_CAB'
      ? 'Shared cab'
      : 'Personal car'
    : listing.transportPreference === 'SHARED_CAB'
      ? 'Shared cab'
      : listing.transportPreference === 'PERSONAL_VEHICLE'
        ? 'Car'
        : 'Car or cab';
  const eachPays = offer
    ? formatMoney(listing.expectedContribution)
    : `~ ${formatMoney(listing.budget)}`;

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          tone="brand"
          title={offer ? 'Offer' : 'Looking'}
          subtitle={detail.creator.fullName}
        />
      }
      contentContainerStyle={styles.content}
      footer={
        !mine && offer && listing.status === 'OPEN' ? (
          <View style={styles.footerRow}>
            <Button
              label={
                detail.viewerInterested
                  ? `Interested ✓ · ${detail.interestCount}`
                  : `I'm interested · ${detail.interestCount}`
              }
              variant="secondary"
              size="sm"
              selected={detail.viewerInterested}
              loading={busy}
              onPress={() => {
                if (!profile) {
                  router.push('/(auth)/login');
                  return;
                }
                void run(() => toggleInterest(listing.id, !detail.viewerInterested, profile.id));
              }}
              style={styles.footerButton}
            />
            {canRequest ? (
              <Button
                variant="highlight"
                label="Request a seat"
                size="sm"
                loading={busy}
                onPress={ask}
                style={styles.footerButton}
              />
            ) : null}
          </View>
        ) : undefined
      }
    >
      <View style={styles.page}>
        <View style={styles.routeHead}>
          <View style={[styles.rail, { backgroundColor: offer ? colors.offer : colors.looking }]} />
          <View style={styles.routeCopy}>
            <Text variant="overline" style={{ color: offer ? colors.accent : colors.yellowInk }}>
              {offer ? 'Offer' : 'Looking'}
            </Text>
            <Text variant="h2">{listing.origin}</Text>
            <Text variant="h2" color="secondary">
              {listing.destination}
            </Text>
            <View style={styles.statusPill}>
              <Text variant="caption" color="accent">
                {statusWord(listing.status)}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.strip}>
          <View style={styles.cell}>
            <Text variant="caption" color="muted">
              Leaves
            </Text>
            <Text variant="meta">{formatClock(listing.departureTime)}</Text>
            <Text variant="caption" color="secondary">
              {formatFullDate(listing.departureDate)}
            </Text>
          </View>
          <View style={styles.cell}>
            <Text variant="caption" color="muted">
              {offer ? 'Seats left' : 'Going'}
            </Text>
            <Text variant="meta" style={offer ? { color: colors.yellowInk } : undefined}>
              {offer ? String(listing.seatsAvailable) : String(listing.travellerCount)}
            </Text>
          </View>
          <View style={styles.cell}>
            <Text variant="caption" color="muted">
              Each pays
            </Text>
            <Text variant="meta" color={offer ? 'success' : 'muted'}>
              {eachPays}
            </Text>
          </View>
        </View>
        {!offer ? (
          <Text variant="caption" color="secondary">
            Not a confirmed ride.
          </Text>
        ) : null}
        <View style={styles.fact}>
          <Text variant="caption" color="muted">
            Pickup
          </Text>
          <Text variant="bodySm">{listing.originDetail?.trim() || 'Not set'}</Text>
        </View>
        <View style={styles.fact}>
          <Text variant="caption" color="muted">
            Car
          </Text>
          <Text variant="bodySm">{car}</Text>
        </View>
        <View style={styles.fact}>
          <Text variant="caption" color="muted">
            Fare
          </Text>
          <Text variant="bodySm">{eachPays}</Text>
        </View>
        {listing.notes ? <Text variant="body">{listing.notes}</Text> : null}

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
          <Button label="Leave ride" variant="danger" loading={busy} onPress={askLeave} />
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
          detail.comments.map((comment) => {
            const writer = authors[comment.authorId];
            const about = [writer?.course, writer?.year != null ? `Yr ${writer.year}` : null]
              .filter(Boolean)
              .join(' · ');
            return (
              <View key={comment.id} style={comment.parentId ? styles.reply : styles.comment}>
                <Text variant="label">
                  {comment.authorName}
                  {about ? ` · ${about}` : ''}
                </Text>
                <Text variant="bodySm">{comment.body}</Text>
              </View>
            );
          })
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
  routeHead: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  rail: {
    width: 3,
    borderRadius: radius.xs,
  },
  routeCopy: {
    flex: 1,
    gap: spacing[1],
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  strip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  cell: {
    flex: 1,
    gap: spacing[1],
    padding: spacing[3],
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
  },
  fact: {
    gap: spacing[1],
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  footerRow: {
    flexDirection: 'column',
    gap: spacing[2],
  },
  footerButton: {
    flex: 1,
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
