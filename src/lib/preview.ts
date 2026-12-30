/**
 * The signed-out preview: an invented campus held in memory. Every function matches lib/live.ts,
 * so the whole app can be tried without an account or a connection. Nobody here is real and
 * nothing is sent anywhere.
 */

import { dateOnly, dateOnlyFromOffset, firstName, hasLeft } from '@/lib/format';
import { hotScore } from '@/lib/hot';
import { inTimeWindow, samePlace } from '@/lib/search';
import { parseMoney } from '@/lib/validation';
import type {
  BoardComment,
  ChatMessage,
  ListingRecord,
  ListingStatus,
  Membership,
  Note,
  OfferListing,
  Reaction,
  SeatRequest,
  StudentProfile,
  TravelListing,
} from '@/types/domain';

import type { Backend } from './api';
import type { ChatWatcher } from './live';

export const PREVIEW_ID = 'me';

const COLLEGE = 'dsce';
const AIRPORT = 'Kempegowda International Airport';
const GATE = 'DSCE Main Gate';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;

let serial = 0;
const nextId = (kind: string) => `${kind}-new-${(serial += 1)}`;

function student(
  id: string,
  fullName: string,
  course: string,
  year: number,
  days: number,
  bio: string,
): StudentProfile {
  return {
    id,
    fullName,
    course,
    year,
    bio,
    collegeId: COLLEGE,
    verificationStatus: 'VERIFIED',
    createdAt: ago(days * DAY),
  };
}

const people: StudentProfile[] = [
  {
    ...student(
      PREVIEW_ID,
      'Aarav Shetty',
      'Computer Science',
      3,
      120,
      'Airport most Fridays. I leave on time and I share the aux.',
    ),
    email: 'aarav@dsce.edu.in',
    showCourse: true,
    showYear: true,
  },
  student(
    'priya',
    'Priya Sharma',
    'Information Science',
    4,
    210,
    'Final year. Airport runs, big boot, no smoking in the car.',
  ),
  student(
    'karthik',
    'Karthik Iyer',
    'Computer Science',
    2,
    70,
    'I book the cab, you bring the snacks.',
  ),
  student('ananya', 'Ananya Rao', 'Electronics', 3, 96, 'Home to Mysuru every other weekend.'),
  student('rahul', 'Rahul Menon', 'Mechanical', 2, 80, 'Electronic City every weekday morning.'),
  student('arjun', 'Arjun Bhat', 'Mechanical', 4, 190, 'Usually late to class, never to a train.'),
  student('divya', 'Divya Pillai', 'Biotechnology', 3, 58, 'Travels with a guitar.'),
  student('meera', 'Meera Nair', 'Civil', 3, 64, 'Quiet in the mornings.'),
  student(
    'sneha',
    'Sneha Reddy',
    'Computer Science',
    1,
    30,
    'First year, still learning the shortcuts.',
  ),
];

/** A time today, this many minutes from now, on a five-minute mark. */
function soon(minutes: number) {
  const when = new Date(Date.now() + minutes * 60_000);
  when.setMinutes(Math.ceil(when.getMinutes() / 5) * 5, 0, 0);
  const time = `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
  return { departureDate: dateOnly(when), departureTime: time };
}
const on = (days: number, time: string) => ({
  departureDate: dateOnlyFromOffset(days),
  departureTime: time,
});

type Leaving = { departureDate: string; departureTime: string };

function offer(
  id: string,
  creatorId: string,
  destination: string,
  leaving: Leaving,
  [total, free]: [number, number],
  share: number | null,
  rest: Partial<OfferListing> = {},
): OfferListing {
  return {
    id,
    creatorId,
    destination,
    ...leaving,
    share,
    collegeId: COLLEGE,
    listingType: 'OFFER',
    transportType: 'PERSONAL_VEHICLE',
    origin: GATE,
    pickup: null,
    notes: null,
    flexibilityMinutes: 15,
    totalSeats: total,
    seatsAvailable: free,
    status: free > 0 ? 'OPEN' : 'FULL',
    createdAt: ago(5 * HOUR),
    ...rest,
  };
}

function looking(
  id: string,
  creatorId: string,
  destination: string,
  leaving: Leaving,
  travellerCount: number,
  budget: number | null,
  rest: Partial<TravelListing> = {},
): TravelListing {
  return {
    id,
    creatorId,
    destination,
    ...leaving,
    travellerCount,
    budget,
    collegeId: COLLEGE,
    listingType: 'LOOKING',
    transportPreference: 'EITHER',
    origin: GATE,
    pickup: null,
    notes: null,
    flexibilityMinutes: 30,
    status: 'OPEN',
    createdAt: ago(3 * HOUR),
    ...rest,
  } as TravelListing;
}

/** Finished rides, so profiles have a history. */
const past = (creatorId: string, destination: string, daysAgo: number[]) =>
  daysAgo.map((days, index) =>
    offer(
      `${creatorId}-past-${index}`,
      creatorId,
      destination,
      on(-days, '17:30'),
      [3, index % 2],
      200,
      {
        status: 'COMPLETED',
        createdAt: ago((days + 1) * DAY),
      },
    ),
  );

let listings: TravelListing[] = [
  offer('r1', 'priya', AIRPORT, soon(95), [4, 1], 300, {
    pickup: 'Security booth',
    notes: 'Space for two suitcases in the boot. I leave on the dot.',
    createdAt: ago(9 * HOUR),
    flexibilityMinutes: 0,
  }),
  offer('r2', 'karthik', 'Majestic', soon(200), [3, 2], 90, {
    transportType: 'SHARED_CAB',
    notes: 'Cab is booked. Splitting it evenly.',
    createdAt: ago(80),
  }),
  offer('r3', 'rahul', 'Electronic City', on(1, '08:10'), [3, 2], null, {
    notes: 'I drive there every weekday anyway. Just be at the gate.',
    createdAt: ago(20 * HOUR),
  }),
  offer('r4', 'ananya', 'Mysuru', on(2, '06:15'), [3, 3], 350, {
    origin: 'DSCE Hostel',
    pickup: 'Hostel gate',
    notes: 'Going home for the weekend. Stopping at Maddur, obviously.',
    createdAt: ago(6 * HOUR),
  }),
  offer('r5', 'arjun', 'Yeshwantpur', on(1, '20:45'), [3, 1], 120, {
    transportType: 'SHARED_CAB',
    notes: 'Catching the 10:30 train. Not waiting for anyone, sorry.',
    createdAt: ago(3 * HOUR),
    flexibilityMinutes: 0,
  }),
  looking('l1', 'divya', AIRPORT, on(1, '04:45'), 1, 350, {
    origin: 'DSCE Hostel',
    notes: '6:40 flight. One cabin bag and a backpack.',
    createdAt: ago(4 * HOUR),
  }),
  looking('l2', 'meera', 'Majestic', on(1, '17:30'), 2, 100, {
    notes: 'Two of us and one big suitcase.',
    createdAt: ago(50),
  }),
  looking('l3', 'sneha', 'KR Puram', on(3, '14:00'), 1, null, { createdAt: ago(26 * HOUR) }),
  // Yours, and the one you have a seat in.
  offer('m1', PREVIEW_ID, AIRPORT, on(1, '17:45'), [4, 2], 250, {
    pickup: 'Security booth',
    notes: 'One suitcase each please.',
    createdAt: ago(28 * HOUR),
  }),
  offer('m2', 'arjun', 'Majestic', soon(150), [3, 0], 80, {
    transportType: 'SHARED_CAB',
    pickup: 'Bus stop opposite the gate',
    createdAt: ago(30 * HOUR),
  }),
  ...past(PREVIEW_ID, AIRPORT, [6, 13, 20]),
  ...past('priya', AIRPORT, [3, 10, 17, 24, 31, 38, 45, 52, 59]),
  ...past('rahul', 'Electronic City', [1, 2, 5, 6, 7, 8, 9, 12]),
  ...past('karthik', 'Majestic', [9, 23, 37]),
  ...past('ananya', 'Mysuru', [12, 26, 40, 54]),
  ...past('arjun', 'Yeshwantpur', [15, 48]),
];

const taken: Record<string, string[]> = {
  m1: ['karthik', 'divya'],
  m2: [PREVIEW_ID, 'priya', 'meera'],
  r1: ['ananya', 'meera', 'sneha'],
  'karthik-past-0': [PREVIEW_ID],
  'priya-past-4': [PREVIEW_ID],
};

let requests: SeatRequest[] = [
  {
    id: 'q1',
    listingId: 'm1',
    requesterId: 'sneha',
    passengerCount: 1,
    message: 'One cabin bag. I can be at the booth by 5:30.',
    status: 'PENDING',
    createdAt: ago(14),
  },
];

const interest: Record<string, Set<string>> = {
  r1: new Set(['a', 'b', 'c', 'd', 'e']),
  r2: new Set(['a', 'b']),
  r3: new Set(['a', 'b', 'c']),
  r4: new Set(['a', 'b', 'c', 'd']),
  l1: new Set(['a']),
  l2: new Set(['a', 'b']),
};

const comments: BoardComment[] = [
  {
    id: 'c1',
    listingId: 'r1',
    authorId: 'karthik',
    authorName: 'Karthik Iyer',
    parentId: null,
    body: 'Are you stopping at T1 or T2?',
    createdAt: ago(4 * HOUR),
  },
  {
    id: 'c2',
    listingId: 'r1',
    authorId: 'priya',
    authorName: 'Priya Sharma',
    parentId: 'c1',
    body: 'Both. T2 first.',
    createdAt: ago(3.6 * HOUR),
  },
  {
    id: 'c3',
    listingId: 'r4',
    authorId: 'meera',
    authorName: 'Meera Nair',
    parentId: null,
    body: 'Can you drop me at the ring road?',
    createdAt: ago(2 * HOUR),
  },
];

interface Chat {
  id: string;
  listingId: string;
  members: string[];
  isSuggestion: boolean;
  readAt: string;
}

const chats: Chat[] = [
  {
    id: 't2',
    listingId: 'm2',
    members: [PREVIEW_ID, 'arjun', 'priya', 'meera'],
    isSuggestion: false,
    readAt: ago(60),
  },
  {
    id: 't1',
    listingId: 'm1',
    members: [PREVIEW_ID, 'karthik', 'divya'],
    isSuggestion: false,
    readAt: ago(29),
  },
  {
    id: 't3',
    listingId: 'l2',
    members: [PREVIEW_ID, 'meera'],
    isSuggestion: true,
    readAt: ago(20),
  },
];

let made = 0;
const said = (
  conversationId: string,
  senderId: string,
  body: string,
  minutes: number,
): ChatMessage => ({
  id: `msg-${(made += 1)}`,
  conversationId,
  senderId,
  body,
  createdAt: ago(minutes),
});

const messages: ChatMessage[] = [
  said('t1', 'karthik', 'Is 5:45 when we meet or when we leave?', 26 * HOUR),
  said('t1', PREVIEW_ID, 'When we leave. Be at the booth by 5:40 please', 25.9 * HOUR),
  said('t1', 'karthik', 'Done', 25.8 * HOUR),
  said('t1', 'divya', 'Can I bring a guitar? Soft case', 35),
  said('t1', PREVIEW_ID, 'Yes, it fits on the back shelf', 30),
  said('t1', 'divya', 'You’re the best. See you at the booth', 12),
  said('t2', 'arjun', 'Cab is booked. White Dzire, I’ll post the number when it comes', 130),
  said('t2', 'priya', 'I’m coming straight from the library', 118),
  said('t2', PREVIEW_ID, 'Same, meet you at the bus stop', 110),
  said('t2', 'arjun', 'Who has the most luggage? You get the front seat', 8),
  said('t3', PREVIEW_ID, 'Hi, are you two still looking for tomorrow evening?', 44),
  said('t3', 'meera', 'Yes! If we find one more we can split a cab', 40),
];

let reactions: Reaction[] = [
  { messageId: 'msg-2', userId: 'karthik', emoji: '👍' },
  { messageId: 'msg-2', userId: 'divya', emoji: '👍' },
  { messageId: 'msg-5', userId: 'divya', emoji: '❤️' },
];

const notes: Note[] = [
  {
    id: 'n1',
    type: 'REQUEST_RECEIVED',
    title: 'Seat request',
    body: 'Sneha asked for 1 seat',
    createdAt: ago(14),
    readAt: null,
    listingId: 'm1',
    conversationId: null,
  },
  {
    id: 'n2',
    type: 'NEW_MESSAGE',
    title: 'New message',
    body: 'Who has the most luggage? You get the front seat',
    createdAt: ago(8),
    readAt: null,
    listingId: 'm2',
    conversationId: 't2',
  },
  {
    id: 'n3',
    type: 'REQUEST_APPROVED',
    title: 'You’re in',
    body: 'Arjun kept a seat for you to Majestic',
    createdAt: ago(29 * HOUR),
    readAt: ago(28 * HOUR),
    listingId: 'm2',
    conversationId: 't2',
  },
];

let blocked: string[] = [];

/* ---------------------------------------------------------------- helpers */

const find = (id: string) => listings.find((listing) => listing.id === id);
const person = (id: string) => people.find((one) => one.id === id) ?? people[0]!;
const change = (id: string, patch: Partial<OfferListing>) => {
  listings = listings.map((one) => (one.id === id ? ({ ...one, ...patch } as TravelListing) : one));
};

function record(listing: TravelListing): ListingRecord {
  const marks = interest[listing.id];
  return {
    listing,
    creator: person(listing.creatorId),
    interestCount: marks?.size ?? 0,
    commentCount: comments.filter((comment) => comment.listingId === listing.id).length,
    viewerInterested: marks?.has(PREVIEW_ID) ?? false,
  };
}

const onBoard = () =>
  listings.filter(
    (one) =>
      one.status === 'OPEN' &&
      one.creatorId !== PREVIEW_ID &&
      !blocked.includes(one.creatorId) &&
      !hasLeft(one),
  );
const leaves = (one: TravelListing) => `${one.departureDate}T${one.departureTime}`;

const noteListeners = new Set<(note: Note) => void>();
const chatWatchers = new Map<string, ChatWatcher>();

function notify(note: Pick<Note, 'type' | 'title' | 'body' | 'listingId' | 'conversationId'>) {
  const fresh: Note = { ...note, id: nextId('note'), createdAt: ago(0), readAt: null };
  notes.unshift(fresh);
  for (const listener of noteListeners) listener(fresh);
}

/** Someone else does something a moment later, the way a real host or rider would. */
const later = (ms: number, work: () => void) => void setTimeout(work, ms);

function seatIn(listing: OfferListing, userId: string, seats: number): string {
  const free = listing.seatsAvailable - seats;
  change(listing.id, { seatsAvailable: free, status: free > 0 ? 'OPEN' : 'FULL' });
  (taken[listing.id] ??= []).push(userId);
  let chat = chats.find((one) => one.listingId === listing.id && !one.isSuggestion);
  if (!chat) {
    chat = {
      id: nextId('chat'),
      listingId: listing.id,
      members: [listing.creatorId],
      isSuggestion: false,
      readAt: ago(0),
    };
    chats.push(chat);
  }
  if (!chat.members.includes(userId)) chat.members.push(userId);
  return chat.id;
}

function receive(conversationId: string, senderId: string, body: string) {
  messages.push({ ...said(conversationId, senderId, body, 0), id: nextId('msg') });
  chatWatchers.get(conversationId)?.onMessage();
}

const REPLIES = ['Perfect, see you there', 'Okay! I’ll be at the gate', 'Got it', 'Works for me'];

const refuse = (message: string) => Promise.reject(new Error(message));
/** Long enough for a loading state to be seen, short enough not to be in the way. */
const arrive = <T>(value: T, ms = 420) =>
  new Promise<T>((done) => setTimeout(() => done(value), ms));

function add(listing: TravelListing): string {
  listings = [listing, ...listings];
  return listing.id;
}

/* ---------------------------------------------------------------- the API */

export const preview: Backend = {
  searchRides: (query) =>
    arrive(
      onBoard()
        .filter((one) => samePlace(one.destination, query.destination))
        .filter((one) => {
          const days =
            Math.abs(Date.parse(one.departureDate) - Date.parse(query.date)) / 86_400_000;
          return days <= query.flexDays && inTimeWindow(one.departureTime, query.timeWindow);
        })
        .filter((one) =>
          one.listingType === 'LOOKING'
            ? query.transport === 'ANY' ||
              ['EITHER', query.transport].includes(one.transportPreference)
            : one.seatsAvailable >= query.travellers &&
              (query.transport === 'ANY' || one.transportType === query.transport) &&
              (query.maxBudget == null || (one.share ?? 0) <= query.maxBudget),
        )
        .sort((a, b) => leaves(a).localeCompare(leaves(b)))
        .map((one) => record(one)),
      900,
    ),

  browseRides: (sort, type, query, page) => {
    const start = page?.offset ?? 0;
    const rows = onBoard()
      .filter((one) => type === 'ALL' || one.listingType === type)
      .filter((one) => !query || samePlace(one.destination, query) || samePlace(one.origin, query))
      .map((one) => record(one));
    const heat = (row: ListingRecord) =>
      hotScore(row.interestCount, row.commentCount, new Date(row.listing.createdAt));
    rows.sort((a, b) => {
      if (sort === 'NEW') return b.listing.createdAt.localeCompare(a.listing.createdAt);
      if (sort === 'LEAVING') return leaves(a.listing).localeCompare(leaves(b.listing));
      return heat(b) - heat(a);
    });
    return arrive(rows.slice(start, start + (page?.limit ?? 20)));
  },

  suggestMatches: (id) => {
    const seed = find(id);
    return arrive(
      seed
        ? onBoard()
            .filter((one) => one.id !== id && samePlace(one.destination, seed.destination))
            .map((one) => record(one))
        : [],
    );
  },

  loadListing: (id) => {
    const listing = find(id);
    if (!listing) return arrive(null);
    const mine = requests.find((one) => one.listingId === id && one.requesterId === PREVIEW_ID);
    return arrive({
      ...record(listing),
      comments: comments.filter(
        (comment) => comment.listingId === id && !blocked.includes(comment.authorId),
      ),
      viewerRequest: mine
        ? { id: mine.id, status: mine.status, passengerCount: mine.passengerCount }
        : null,
      membership: taken[id]?.includes(PREVIEW_ID) ? 'ACTIVE' : null,
    });
  },

  publishOffer: (draft) => {
    const id = add(
      offer(
        nextId('ride'),
        PREVIEW_ID,
        draft.destination.trim(),
        { departureDate: draft.date, departureTime: draft.time },
        [draft.seats, draft.seats],
        parseMoney(draft.contribution),
        {
          origin: draft.origin.trim(),
          pickup: draft.pickup.trim() || null,
          notes: draft.notes.trim() || null,
          transportType: draft.transport,
          flexibilityMinutes: draft.flexibility,
          createdAt: ago(0),
        },
      ),
    );
    later(7000, () => {
      requests.unshift({
        id: nextId('ask'),
        listingId: id,
        requesterId: 'sneha',
        passengerCount: 1,
        message: 'Can I join? I have one bag.',
        status: 'PENDING',
        createdAt: ago(0),
      });
      notify({
        type: 'REQUEST_RECEIVED',
        title: 'Seat request',
        body: 'Sneha asked for 1 seat',
        listingId: id,
        conversationId: null,
      });
    });
    return arrive(id, 700);
  },

  publishLooking: (draft) =>
    arrive(
      add(
        looking(
          nextId('ride'),
          PREVIEW_ID,
          draft.destination.trim(),
          { departureDate: draft.date, departureTime: draft.time },
          draft.travellers,
          parseMoney(draft.budget),
          {
            origin: draft.origin.trim(),
            pickup: draft.pickup.trim() || null,
            notes: draft.notes.trim() || null,
            transportPreference: draft.transport,
            flexibilityMinutes: draft.flexibility,
            createdAt: ago(0),
          } as Partial<TravelListing>,
        ),
      ),
      700,
    ),

  requestSeat: (listingId, passengerCount, message) => {
    const listing = find(listingId);
    if (listing?.listingType !== 'OFFER' || listing.seatsAvailable < passengerCount) {
      return refuse('Not enough seats left');
    }
    const id = nextId('ask');
    requests.unshift({
      id,
      listingId,
      requesterId: PREVIEW_ID,
      passengerCount,
      message: message || null,
      status: 'PENDING',
      createdAt: ago(0),
    });
    later(5000, () => {
      const ask = requests.find((one) => one.id === id);
      const now = find(listingId);
      if (ask?.status !== 'PENDING' || now?.listingType !== 'OFFER') return;
      ask.status = 'APPROVED';
      const chatId = seatIn(now, PREVIEW_ID, passengerCount);
      const host = firstName(person(now.creatorId).fullName);
      notify({
        type: 'REQUEST_APPROVED',
        title: 'You’re in',
        body: `${host} kept a seat for you to ${now.destination}`,
        listingId,
        conversationId: chatId,
      });
      later(4000, () =>
        receive(chatId, now.creatorId, 'Hi! Come to the pickup five minutes early please'),
      );
    });
    return arrive(id, 600);
  },

  respondToRequest: (requestId, approve) => {
    const ask = requests.find((one) => one.id === requestId);
    const listing = ask ? find(ask.listingId) : undefined;
    if (!ask || listing?.listingType !== 'OFFER') return refuse('That request is gone');
    if (approve && listing.seatsAvailable < ask.passengerCount)
      return refuse('Not enough seats left');
    ask.status = approve ? 'APPROVED' : 'REJECTED';
    if (approve) {
      const chatId = seatIn(listing, ask.requesterId, ask.passengerCount);
      later(3500, () => receive(chatId, ask.requesterId, 'Thank you! See you there'));
    }
    return arrive(undefined, 500);
  },

  cancelRequest: (requestId) => {
    requests = requests.map((one) =>
      one.id === requestId ? { ...one, status: 'CANCELLED' } : one,
    );
    return arrive(undefined);
  },

  leaveRide: (listingId) => {
    const listing = find(listingId);
    taken[listingId] = (taken[listingId] ?? []).filter((id) => id !== PREVIEW_ID);
    if (listing?.listingType === 'OFFER')
      change(listingId, { seatsAvailable: listing.seatsAvailable + 1, status: 'OPEN' });
    requests = requests.filter(
      (one) => one.listingId !== listingId || one.requesterId !== PREVIEW_ID,
    );
    const chat = chats.find((one) => one.listingId === listingId);
    if (chat) chat.members = chat.members.filter((id) => id !== PREVIEW_ID);
    return arrive(undefined);
  },

  setListingStatus: (listingId, status: ListingStatus) => {
    change(listingId, { status });
    if (status !== 'OPEN') {
      requests = requests.map((one) =>
        one.listingId === listingId && one.status === 'PENDING'
          ? { ...one, status: 'CANCELLED' }
          : one,
      );
    }
    return arrive(undefined);
  },

  expressInterest: (listingId) => {
    const listing = find(listingId);
    if (!listing) return refuse('That post is gone');
    const open = chats.find(
      (one) => one.listingId === listingId && one.members.includes(PREVIEW_ID),
    );
    if (open) return arrive(open.id);
    const id = nextId('chat');
    chats.push({
      id,
      listingId,
      members: [PREVIEW_ID, listing.creatorId],
      isSuggestion: true,
      readAt: ago(0),
    });
    return arrive(id);
  },

  toggleInterest: (listingId, isOn) => {
    const marks = (interest[listingId] ??= new Set());
    if (isOn) marks.add(PREVIEW_ID);
    else marks.delete(PREVIEW_ID);
    return arrive(undefined, 150);
  },

  addComment: (listingId, authorId, body, parentId) => {
    comments.push({
      id: nextId('comment'),
      listingId,
      authorId,
      authorName: person(authorId).fullName,
      parentId: parentId ?? null,
      body: body.trim(),
      createdAt: ago(0),
    });
    return arrive(undefined, 250);
  },

  loadOwnedListings: (userId) => arrive(listings.filter((one) => one.creatorId === userId)),
  loadRequests: () =>
    arrive(
      requests.filter(
        (one) => one.requesterId === PREVIEW_ID || find(one.listingId)?.creatorId === PREVIEW_ID,
      ),
    ),
  loadMemberships: (userId) =>
    arrive(
      Object.entries(taken)
        .filter(([, ids]) => ids.includes(userId))
        .map(([listingId]): Membership => ({ listingId, seats: 1, status: 'ACTIVE' })),
    ),
  loadListingsByIds: (ids) =>
    arrive(
      listings.filter((one) => ids.includes(one.id)),
      60,
    ),
  loadRiders: (listingId) => arrive((taken[listingId] ?? []).map(person), 60),
  loadStudents: (ids) =>
    arrive(
      people.filter((one) => ids.includes(one.id)),
      60,
    ),

  loadInbox: () =>
    arrive(
      chats
        .filter(
          (chat) =>
            chat.members.includes(PREVIEW_ID) && !chat.members.some((id) => blocked.includes(id)),
        )
        .map((chat) => {
          const listing = find(chat.listingId)!;
          const thread = messages.filter((message) => message.conversationId === chat.id);
          const last = thread.at(-1);
          return {
            id: chat.id,
            listingId: chat.listingId,
            origin: listing.origin,
            destination: listing.destination,
            listingType: listing.listingType,
            isSuggestion: chat.isSuggestion,
            lastBody: last?.body ?? null,
            lastAt: last?.createdAt ?? null,
            unread: thread.filter(
              (one) => one.senderId !== PREVIEW_ID && one.createdAt > chat.readAt,
            ).length,
            otherName: person(chat.members.find((id) => id !== PREVIEW_ID) ?? PREVIEW_ID).fullName,
          };
        })
        .sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? '')),
    ),

  loadMessages: (conversationId) =>
    arrive(
      messages.filter((message) => message.conversationId === conversationId),
      120,
    ),

  sendMessage: (conversationId, senderId, body) => {
    messages.push({
      id: nextId('msg'),
      conversationId,
      senderId,
      body: body.trim(),
      createdAt: ago(0),
    });
    const others =
      chats.find((chat) => chat.id === conversationId)?.members.filter((id) => id !== PREVIEW_ID) ??
      [];
    const who = others[messages.length % Math.max(others.length, 1)];
    if (who) {
      later(1300, () => chatWatchers.get(conversationId)?.onTyping(who));
      later(3300, () => receive(conversationId, who, REPLIES[messages.length % REPLIES.length]!));
    }
    return arrive(undefined, 200);
  },

  markConversationRead: (conversationId) => {
    const chat = chats.find((one) => one.id === conversationId);
    if (chat) chat.readAt = ago(0);
    for (const note of notes) if (note.conversationId === conversationId) note.readAt ??= ago(0);
    return arrive(undefined, 0);
  },

  loadReactions: (conversationId) => {
    const ids = new Set(
      messages.filter((one) => one.conversationId === conversationId).map((one) => one.id),
    );
    return arrive(
      reactions.filter((one) => ids.has(one.messageId)),
      60,
    );
  },
  setReaction: (_conversationId, reaction, isOn) => {
    reactions = reactions.filter(
      (one) =>
        one.messageId !== reaction.messageId ||
        one.userId !== reaction.userId ||
        one.emoji !== reaction.emoji,
    );
    if (isOn) reactions.push(reaction);
    return arrive(undefined, 80);
  },
  watchChat: (conversationId, watcher) => {
    chatWatchers.set(conversationId, watcher);
    return { typing: () => undefined, stop: () => void chatWatchers.delete(conversationId) };
  },

  loadNotes: () => arrive([...notes]),
  markNoteRead: (id) => {
    const note = notes.find((one) => one.id === id);
    if (note) note.readAt ??= ago(0);
    return arrive(undefined, 0);
  },
  markNotesRead: () => {
    for (const note of notes) note.readAt ??= ago(0);
    return arrive(undefined, 0);
  },
  watchNotes: (_userId, onNew) => {
    noteListeners.add(onNew);
    return () => void noteListeners.delete(onNew);
  },
  loadChatMembers: (ids) =>
    arrive(
      chats
        .filter((chat) => ids.includes(chat.id))
        .flatMap((chat) => chat.members.map((userId) => ({ conversationId: chat.id, userId }))),
      60,
    ),
  savePushToken: () => arrive(false, 0),
  dropPushToken: () => arrive(undefined, 0),

  updateProfile: (userId, input) => {
    const me = people.find((one) => one.id === userId);
    if (me) Object.assign(me, { ...input, course: input.course || null, bio: input.bio || null });
    return arrive(undefined, 400);
  },
  loadBlocks: () => arrive(blocked.map((id) => ({ id, name: person(id).fullName }))),
  blockUser: (_me, id) => {
    blocked = [...new Set([...blocked, id])];
    return arrive(undefined);
  },
  unblockUser: (id) => {
    blocked = blocked.filter((one) => one !== id);
    return arrive(undefined);
  },
  reportUser: () => arrive(undefined),

  unreadCounts: () =>
    arrive(
      {
        messages: chats
          .filter((chat) => chat.members.includes(PREVIEW_ID))
          .reduce(
            (sum, chat) =>
              sum +
              messages.filter(
                (one) =>
                  one.conversationId === chat.id &&
                  one.senderId !== PREVIEW_ID &&
                  one.createdAt > chat.readAt,
              ).length,
            0,
          ),
        notes: notes.filter((note) => !note.readAt).length,
      },
      0,
    ),
};

/** The student you are while signed out. */
export function previewProfile(): StudentProfile {
  return { ...person(PREVIEW_ID) };
}
