/** What each screen needs, gathered in one call. Works on the real backend and on the preview. */

import { api } from '@/lib/api';
import { hasLeft } from '@/lib/format';
import type {
  InboxThread,
  ListingDetail,
  ListingRecord,
  SeatRequest,
  StudentProfile,
  TravelListing,
} from '@/types/domain';

export type TripRole = 'HOSTING' | 'RIDING' | 'ASKED' | 'LOOKING';

export interface Trip {
  listing: TravelListing;
  role: TripRole;
  host: StudentProfile;
  /** Unanswered requests, when you host it. */
  asks: number;
  past: boolean;
}

/** Someone wants a seat in your ride. */
export interface Ask extends SeatRequest {
  person: StudentProfile;
  listing: TravelListing;
}

const byDeparture = (a: TravelListing, b: TravelListing) =>
  `${a.departureDate}${a.departureTime}`.localeCompare(`${b.departureDate}${b.departureTime}`);

const isPast = (listing: TravelListing) =>
  listing.status === 'COMPLETED' || listing.status === 'CANCELLED' || hasLeft(listing);

const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));

export async function loadTrips(me: StudentProfile): Promise<{ trips: Trip[]; asks: Ask[] }> {
  const [owned, memberships, requests] = await Promise.all([
    api().loadOwnedListings(me.id),
    api().loadMemberships(me.id),
    api().loadRequests(),
  ]);
  const mine = byId(owned);
  const waiting = requests.filter((request) => request.status === 'PENDING');
  const riding = memberships
    .filter((row) => row.status === 'ACTIVE' && !mine.has(row.listingId))
    .map((row) => row.listingId);
  const asked = waiting
    .filter((request) => request.requesterId === me.id)
    .map((row) => row.listingId);
  const incoming = waiting.filter((request) => mine.has(request.listingId));

  const others = await api().loadListingsByIds([...new Set([...riding, ...asked])]);
  const people = byId(
    await api().loadStudents([
      ...others.map((listing) => listing.creatorId),
      ...incoming.map((request) => request.requesterId),
    ]),
  );

  const trips: Trip[] = [
    ...owned.map((listing): Trip => ({
      listing,
      role: listing.listingType === 'OFFER' ? 'HOSTING' : 'LOOKING',
      host: me,
      asks: incoming.filter((request) => request.listingId === listing.id).length,
      past: isPast(listing),
    })),
    ...others.flatMap((listing): Trip[] => {
      const host = people.get(listing.creatorId);
      if (!host) return [];
      const role = riding.includes(listing.id) ? 'RIDING' : 'ASKED';
      return [{ listing, role, host, asks: 0, past: isPast(listing) }];
    }),
  ].sort((a, b) => byDeparture(a.listing, b.listing));

  const asks = incoming.flatMap((request): Ask[] => {
    const person = people.get(request.requesterId);
    const listing = mine.get(request.listingId);
    return person && listing && !isPast(listing) ? [{ ...request, person, listing }] : [];
  });
  return { trips, asks };
}

/** Rides on the board that have not left yet. */
export async function loadBoard(
  ...args: Parameters<ReturnType<typeof api>['browseRides']>
): Promise<{ rows: ListingRecord[]; received: number }> {
  const rows = await api().browseRides(...args);
  return { rows: rows.filter((row) => !hasLeft(row.listing)), received: rows.length };
}

export async function loadHome(me: StudentProfile) {
  const [{ trips, asks }, board, threads] = await Promise.all([
    loadTrips(me),
    loadBoard('LEAVING', 'ALL', '', { limit: 12 }),
    api()
      .loadInbox()
      .catch(() => []),
  ]);
  const next = trips.find((trip) => !trip.past && trip.role !== 'LOOKING') ?? null;
  return {
    trips,
    next,
    chatId: threads.find((thread) => thread.listingId === next?.listing.id)?.id ?? null,
    asks,
    leaving: board.rows.slice(0, 6),
  };
}

export async function loadRide(id: string, me: StudentProfile | null) {
  const detail = await api().loadListing(id);
  if (!detail) return null;
  const mine = me?.id === detail.listing.creatorId;
  const inside = mine || detail.membership === 'ACTIVE';
  const offer = detail.listing.listingType === 'OFFER';
  const [riders, requests, similar, writers, threads] = await Promise.all([
    inside && offer
      ? api()
          .loadRiders(id)
          .catch(() => [])
      : [],
    mine && offer ? api().loadRequests() : [],
    api()
      .suggestMatches(id)
      .catch(() => []),
    api()
      .loadStudents(detail.comments.map((comment) => comment.authorId))
      .catch(() => []),
    inside
      ? api()
          .loadInbox()
          .catch(() => [])
      : [],
  ]);
  const waiting = requests.filter((row) => row.listingId === id && row.status === 'PENDING');
  const people = byId(await api().loadStudents(waiting.map((row) => row.requesterId)));
  const asks = waiting.flatMap((request): Ask[] => {
    const person = people.get(request.requesterId);
    return person ? [{ ...request, person, listing: detail.listing }] : [];
  });
  return {
    detail,
    chatId: threads.find((thread) => thread.listingId === id && !thread.isSuggestion)?.id ?? null,
    riders,
    asks,
    similar: similar.filter((row) => !hasLeft(row.listing)).slice(0, 3),
    writers: byId(writers),
  };
}

export type RidePage = NonNullable<Awaited<ReturnType<typeof loadRide>>>;

export interface InboxRow extends InboxThread {
  listing: TravelListing | null;
  people: StudentProfile[];
}

export async function loadInboxRows(me: StudentProfile): Promise<InboxRow[]> {
  const threads = await api().loadInbox();
  const [listings, members] = await Promise.all([
    api().loadListingsByIds(threads.map((thread) => thread.listingId)),
    api().loadChatMembers(threads.map((thread) => thread.id)),
  ]);
  const people = byId(await api().loadStudents(members.map((row) => row.userId)));
  const rides = byId(listings);
  return threads.map((thread) => ({
    ...thread,
    listing: rides.get(thread.listingId) ?? null,
    people: members
      .filter((row) => row.conversationId === thread.id && row.userId !== me.id)
      .flatMap((row) => people.get(row.userId) ?? []),
  }));
}

export async function loadChat(conversationId: string, me: StudentProfile) {
  const [thread] = (await api().loadInbox()).filter((row) => row.id === conversationId);
  if (!thread) return null;
  const [members, detail] = await Promise.all([
    api().loadChatMembers([conversationId]),
    api()
      .loadListing(thread.listingId)
      .catch((): ListingDetail | null => null),
  ]);
  const people = await api().loadStudents(members.map((row) => row.userId));
  return {
    thread,
    listing: detail?.listing ?? null,
    people: byId(people),
    others: people.filter((person) => person.id !== me.id),
  };
}

export interface StudentPage {
  person: StudentProfile;
  /** Rides they hosted that have already left with someone else in the car. */
  hosted: number;
  /** Seats they gave away on those rides. */
  seatsShared: number;
  /** Where they go most, once there is a pattern. */
  usual: string | null;
  upcoming: TravelListing[];
}

/** Counts come from their own posts. Nothing here is a rating. */
export async function loadStudentPage(id: string): Promise<StudentPage | null> {
  const [[person], posts] = await Promise.all([
    api().loadStudents([id]),
    api().loadOwnedListings(id),
  ]);
  if (!person) return null;
  let hosted = 0;
  let seatsShared = 0;
  const trips = new Map<string, number>();
  for (const post of posts) {
    if (post.status !== 'CANCELLED')
      trips.set(post.destination, (trips.get(post.destination) ?? 0) + 1);
    if (post.listingType !== 'OFFER' || post.status === 'CANCELLED' || !isPast(post)) continue;
    const filled = post.totalSeats - post.seatsAvailable;
    if (filled > 0) hosted += 1;
    seatsShared += filled;
  }
  const [usual] = [...trips.entries()].sort((a, b) => b[1] - a[1]);
  return {
    person,
    hosted,
    seatsShared,
    usual: usual && usual[1] >= 2 ? usual[0] : null,
    upcoming: posts
      .filter((post) => !isPast(post) && ['OPEN', 'FULL'].includes(post.status))
      .sort(byDeparture),
  };
}
