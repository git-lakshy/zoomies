/**
 * DEVELOPMENT-ONLY MOCK DATA.
 *
 * Nothing in this file is real: the students, journeys, requests, messages and
 * notifications are fictional. There is no backend, no auth and no network call.
 * Phase 3 replaces this module with Supabase queries — do not ship it as-is.
 */

import type {
  ActivityItem,
  AppNotification,
  Conversation,
  JoinRequest,
  MatchSuggestion,
  Message,
  StudentProfile,
  TravelListing,
} from '@/types/domain';

export const MOCK_MODE = true;
export const MOCK_NOTICE = 'Demo data · Phase 2 preview. No backend is connected.';

const COLLEGE_ID = 'college_dsce';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar date offset from today, `YYYY-MM-DD`. */
function dateFromToday(offsetDays: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export const currentUserId = 'stu_aarav';

export const students: StudentProfile[] = [
  {
    id: currentUserId,
    fullName: 'Aarav Shetty',
    collegeId: COLLEGE_ID,
    email: 'aarav.shetty@dsce.edu.in',
    course: 'Computer Science',
    year: 3,
    bio: 'Usually heading to the airport on Friday evenings. Happy to split a cab.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(120),
  },
  {
    id: 'stu_ananya',
    fullName: 'Ananya Rao',
    collegeId: COLLEGE_ID,
    email: 'ananya.rao@dsce.edu.in',
    course: 'Electronics',
    year: 3,
    bio: 'Weekend trips home to Mysuru. Quiet passenger, good playlist.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(96),
  },
  {
    id: 'stu_rahul',
    fullName: 'Rahul Menon',
    collegeId: COLLEGE_ID,
    email: 'rahul.menon@dsce.edu.in',
    course: 'Mechanical',
    year: 2,
    bio: 'Drives to Electronic City most mornings.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(80),
  },
  {
    id: 'stu_priya',
    fullName: 'Priya Sharma',
    collegeId: COLLEGE_ID,
    email: 'priya.sharma@dsce.edu.in',
    course: 'Information Science',
    year: 4,
    bio: 'Final year. Airport runs and Whitefield commutes.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(210),
  },
  {
    id: 'stu_karthik',
    fullName: 'Karthik Iyer',
    collegeId: COLLEGE_ID,
    email: 'karthik.iyer@dsce.edu.in',
    course: 'Computer Science',
    year: 2,
    bio: 'Always up for a shared cab if the timing works.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(70),
  },
  {
    id: 'stu_meera',
    fullName: 'Meera Nair',
    collegeId: COLLEGE_ID,
    email: 'meera.nair@dsce.edu.in',
    course: 'Civil',
    year: 3,
    bio: 'Travelling with a friend this week. One large suitcase.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(64),
  },
  {
    id: 'stu_sneha',
    fullName: 'Sneha Reddy',
    collegeId: COLLEGE_ID,
    email: 'sneha.reddy@dsce.edu.in',
    course: 'Computer Science',
    year: 1,
    bio: 'First year. Still learning the Bengaluru shortcuts.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(30),
  },
  {
    id: 'stu_arjun',
    fullName: 'Arjun Bhat',
    collegeId: COLLEGE_ID,
    email: 'arjun.bhat@dsce.edu.in',
    course: 'Mechanical',
    year: 4,
    bio: 'Planning a Mysuru trip with two classmates.',
    verificationStatus: 'VERIFIED',
    createdAt: daysAgo(190),
  },
  {
    id: 'stu_divya',
    fullName: 'Divya Pillai',
    collegeId: COLLEGE_ID,
    email: 'divya.pillai@dsce.edu.in',
    course: 'Electronics',
    year: 2,
    bio: 'Short city trips around Jayanagar and Banashankari.',
    verificationStatus: 'PENDING',
    createdAt: daysAgo(12),
  },
];

export const studentsById: Record<string, StudentProfile> = students.reduce<
  Record<string, StudentProfile>
>((accumulator, student) => {
  accumulator[student.id] = student;
  return accumulator;
}, {});

export function getStudent(id: string): StudentProfile | undefined {
  return studentsById[id];
}

export const listings: TravelListing[] = [
  {
    id: 'lst_offer_airport',
    creatorId: currentUserId,
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Kempegowda International Airport',
    destinationDetail: 'Terminal 1 departures',
    departureDate: dateFromToday(0),
    departureTime: '18:30',
    flexibilityMinutes: 20,
    totalSeats: 4,
    seatsAvailable: 2,
    expectedContribution: 250,
    notes: 'Leaving after the 5 PM lab. Boot space for two cabin bags.',
    status: 'OPEN',
    createdAt: daysAgo(2),
    distanceKm: 34,
  },
  {
    id: 'lst_offer_airport_priya',
    creatorId: 'stu_priya',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'PERSONAL_VEHICLE',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Kempegowda International Airport',
    destinationDetail: 'Terminal 1 departures',
    departureDate: dateFromToday(0),
    departureTime: '18:00',
    flexibilityMinutes: 10,
    totalSeats: 3,
    seatsAvailable: 1,
    expectedContribution: 300,
    notes: 'One cabin bag per person. Leaving sharply at 6.',
    status: 'OPEN',
    createdAt: hoursAgo(5),
    distanceKm: 34,
  },
  {
    id: 'lst_offer_railway',
    creatorId: 'stu_ananya',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'PERSONAL_VEHICLE',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'KSR Bengaluru City Railway Station',
    destinationDetail: 'Majestic side entrance',
    departureDate: dateFromToday(1),
    departureTime: '16:00',
    flexibilityMinutes: 15,
    totalSeats: 3,
    seatsAvailable: 2,
    expectedContribution: 150,
    notes: 'Can drop near the metro station too.',
    status: 'OPEN',
    createdAt: hoursAgo(8),
    distanceKm: 11,
  },
  {
    id: 'lst_offer_majestic',
    creatorId: 'stu_karthik',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Majestic (Kempegowda Bus Station)',
    destinationDetail: 'Platform 6 drop-off',
    departureDate: dateFromToday(0),
    departureTime: '17:45',
    flexibilityMinutes: 25,
    totalSeats: 4,
    seatsAvailable: 1,
    expectedContribution: 120,
    notes: 'Booking the cab at 5:30. One seat left.',
    status: 'OPEN',
    createdAt: hoursAgo(3),
    distanceKm: 10,
  },
  {
    id: 'lst_offer_whitefield',
    creatorId: 'stu_priya',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'PERSONAL_VEHICLE',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Whitefield (ITPL)',
    destinationDetail: 'ITPL main entrance',
    departureDate: dateFromToday(2),
    departureTime: '08:30',
    flexibilityMinutes: 15,
    totalSeats: 4,
    seatsAvailable: 3,
    expectedContribution: 200,
    notes: 'Morning commute. Quiet music, no smoking.',
    status: 'OPEN',
    createdAt: daysAgo(1),
    distanceKm: 22,
  },
  {
    id: 'lst_offer_ecity',
    creatorId: 'stu_rahul',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Electronic City Phase 1',
    destinationDetail: 'Infosys gate 2',
    departureDate: dateFromToday(1),
    departureTime: '09:00',
    flexibilityMinutes: 10,
    totalSeats: 3,
    seatsAvailable: 0,
    expectedContribution: 180,
    notes: 'All seats taken for tomorrow.',
    status: 'FULL',
    createdAt: daysAgo(1),
    distanceKm: 18,
  },
  {
    id: 'lst_look_airport',
    creatorId: 'stu_meera',
    collegeId: COLLEGE_ID,
    listingType: 'LOOKING',
    transportPreference: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Kempegowda International Airport',
    destinationDetail: 'Terminal 1 departures',
    departureDate: dateFromToday(0),
    departureTime: '19:00',
    flexibilityMinutes: 30,
    travellerCount: 2,
    budget: 300,
    notes: 'Two of us, one large suitcase. Happy to split a cab.',
    status: 'OPEN',
    createdAt: minutesAgo(45),
    distanceKm: 34,
  },
  {
    id: 'lst_look_railway',
    creatorId: 'stu_sneha',
    collegeId: COLLEGE_ID,
    listingType: 'LOOKING',
    transportPreference: 'EITHER',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'KSR Bengaluru City Railway Station',
    destinationDetail: 'Majestic side entrance',
    departureDate: dateFromToday(1),
    departureTime: '15:30',
    flexibilityMinutes: 20,
    travellerCount: 1,
    budget: 200,
    notes: 'One backpack. Can leave a little earlier if needed.',
    status: 'OPEN',
    createdAt: hoursAgo(2),
    distanceKm: 11,
  },
  {
    id: 'lst_look_mysore',
    creatorId: 'stu_arjun',
    collegeId: COLLEGE_ID,
    listingType: 'LOOKING',
    transportPreference: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Mysuru city centre',
    destinationDetail: 'Near Mysuru Palace',
    departureDate: dateFromToday(3),
    departureTime: '07:00',
    flexibilityMinutes: 45,
    travellerCount: 3,
    budget: 450,
    notes: 'Three of us for a day trip. Looking to split a cab both ways.',
    status: 'OPEN',
    createdAt: hoursAgo(6),
    distanceKm: 145,
  },
  {
    id: 'lst_look_jayanagar',
    creatorId: 'stu_divya',
    collegeId: COLLEGE_ID,
    listingType: 'LOOKING',
    transportPreference: 'EITHER',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Jayanagar 4th Block',
    destinationDetail: 'Near the metro station',
    departureDate: dateFromToday(0),
    departureTime: '18:00',
    flexibilityMinutes: 15,
    travellerCount: 1,
    budget: 100,
    notes: 'Short trip after class. Auto or shared cab both work.',
    status: 'OPEN',
    createdAt: minutesAgo(20),
    distanceKm: 7,
  },
  {
    id: 'lst_offer_cancelled',
    creatorId: 'stu_ananya',
    collegeId: COLLEGE_ID,
    listingType: 'OFFER',
    transportType: 'SHARED_CAB',
    origin: 'DSCE Main Gate',
    originDetail: 'Banashankari, Bengaluru',
    destination: 'Kempegowda International Airport',
    destinationDetail: 'Terminal 1 departures',
    departureDate: dateFromToday(1),
    departureTime: '05:30',
    flexibilityMinutes: 0,
    totalSeats: 4,
    seatsAvailable: 4,
    expectedContribution: 350,
    notes: 'Early morning flight run. Cancelled by the host.',
    status: 'CANCELLED',
    createdAt: daysAgo(3),
    distanceKm: 34,
  },
];

export const listingsById: Record<string, TravelListing> = listings.reduce<
  Record<string, TravelListing>
>((accumulator, listing) => {
  accumulator[listing.id] = listing;
  return accumulator;
}, {});

export function getListing(id: string): TravelListing | undefined {
  return listingsById[id];
}

export function getCreator(listing: TravelListing): StudentProfile | undefined {
  return getStudent(listing.creatorId);
}

export const joinRequests: JoinRequest[] = [
  {
    id: 'req_in_meera',
    listingId: 'lst_offer_airport',
    requesterId: 'stu_meera',
    passengerCount: 2,
    message:
      'Hi Aarav! Meera and I are on the 9 PM flight. Could we join? We have one large bag.',
    status: 'PENDING',
    createdAt: minutesAgo(20),
  },
  {
    id: 'req_in_sneha',
    listingId: 'lst_offer_airport',
    requesterId: 'stu_sneha',
    passengerCount: 1,
    message: "If there's still a seat, I'd love to join. I can be at the main gate by 6:10.",
    status: 'PENDING',
    createdAt: hoursAgo(1),
  },
  {
    id: 'req_in_karthik',
    listingId: 'lst_offer_airport',
    requesterId: 'stu_karthik',
    passengerCount: 2,
    message: 'Thanks for approving! See you at the gate.',
    status: 'APPROVED',
    createdAt: daysAgo(2),
  },
  {
    id: 'req_out_ananya',
    listingId: 'lst_offer_railway',
    requesterId: currentUserId,
    passengerCount: 1,
    message: 'Heading to the railway station tomorrow. One seat please.',
    status: 'PENDING',
    createdAt: hoursAgo(3),
  },
  {
    id: 'req_out_priya',
    listingId: 'lst_offer_whitefield',
    requesterId: currentUserId,
    passengerCount: 1,
    message: 'Would love a seat for the Whitefield run on Monday.',
    status: 'APPROVED',
    createdAt: daysAgo(1),
  },
  {
    id: 'req_out_rahul',
    listingId: 'lst_offer_ecity',
    requesterId: currentUserId,
    passengerCount: 1,
    message: 'Any chance of a seat to Electronic City tomorrow?',
    status: 'REJECTED',
    createdAt: daysAgo(2),
  },
];

export function getPendingRequestCount(listingId: string): number {
  return joinRequests.filter(
    (request) => request.listingId === listingId && request.status === 'PENDING',
  ).length;
}

export const conversations: Conversation[] = [
  {
    id: 'conv_airport',
    listingId: 'lst_offer_airport',
    participantIds: [currentUserId, 'stu_karthik'],
    lastMessagePreview: "I'll be at the main gate by 6:15.",
    lastMessageAt: minutesAgo(25),
    unreadCount: 2,
    isSuggestion: false,
  },
  {
    id: 'conv_meera',
    listingId: 'lst_look_airport',
    participantIds: [currentUserId, 'stu_meera'],
    lastMessagePreview: 'We are flexible too. Want to split a cab if nothing opens up?',
    lastMessageAt: hoursAgo(1),
    unreadCount: 1,
    isSuggestion: true,
  },
  {
    id: 'conv_railway',
    listingId: 'lst_offer_railway',
    participantIds: [currentUserId, 'stu_ananya'],
    lastMessagePreview: "Your request is pending — I'll confirm by 5 PM.",
    lastMessageAt: hoursAgo(3),
    unreadCount: 0,
    isSuggestion: false,
  },
  {
    id: 'conv_priya',
    listingId: 'lst_offer_whitefield',
    participantIds: [currentUserId, 'stu_priya'],
    lastMessagePreview: 'Confirmed! Pickup at the main gate, 8:15 AM.',
    lastMessageAt: daysAgo(1),
    unreadCount: 0,
    isSuggestion: false,
  },
];

export const messages: Message[] = [
  {
    id: 'msg_1',
    conversationId: 'conv_airport',
    senderId: currentUserId,
    body: 'Hey Karthik! You are confirmed for the airport run today.',
    createdAt: hoursAgo(2),
    readAt: hoursAgo(2),
  },
  {
    id: 'msg_2',
    conversationId: 'conv_airport',
    senderId: 'stu_karthik',
    body: 'Perfect, thank you. I have one cabin bag.',
    createdAt: minutesAgo(50),
    readAt: minutesAgo(40),
  },
  {
    id: 'msg_3',
    conversationId: 'conv_airport',
    senderId: 'stu_karthik',
    body: "I'll be at the main gate by 6:15.",
    createdAt: minutesAgo(25),
    readAt: null,
  },
  {
    id: 'msg_4',
    conversationId: 'conv_meera',
    senderId: 'stu_meera',
    body: 'Hi! We are also heading to the airport around 7. Are you booking a cab?',
    createdAt: hoursAgo(2),
    readAt: hoursAgo(2),
  },
  {
    id: 'msg_5',
    conversationId: 'conv_meera',
    senderId: currentUserId,
    body: 'I already have a shared cab booked. Two seats might open up.',
    createdAt: hoursAgo(1.5),
    readAt: hoursAgo(1.5),
  },
  {
    id: 'msg_6',
    conversationId: 'conv_meera',
    senderId: 'stu_meera',
    body: 'We are flexible too. Want to split a cab if nothing opens up?',
    createdAt: hoursAgo(1),
    readAt: null,
  },
  {
    id: 'msg_7',
    conversationId: 'conv_railway',
    senderId: currentUserId,
    body: 'Hi Ananya, I sent a request for tomorrow. Let me know if a seat is free.',
    createdAt: hoursAgo(4),
    readAt: hoursAgo(4),
  },
  {
    id: 'msg_8',
    conversationId: 'conv_railway',
    senderId: 'stu_ananya',
    body: "Your request is pending — I'll confirm by 5 PM.",
    createdAt: hoursAgo(3),
    readAt: hoursAgo(2.5),
  },
  {
    id: 'msg_9',
    conversationId: 'conv_priya',
    senderId: 'stu_priya',
    body: 'Confirmed! Pickup at the main gate, 8:15 AM.',
    createdAt: daysAgo(1),
    readAt: daysAgo(1),
  },
];

export function getConversationMessages(conversationId: string): Message[] {
  return messages
    .filter((message) => message.conversationId === conversationId)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export const unreadMessageCount = conversations.reduce(
  (total, conversation) => total + conversation.unreadCount,
  0,
);

export const notifications: AppNotification[] = [
  {
    id: 'notif_request',
    type: 'REQUEST_RECEIVED',
    title: 'New join request',
    body: 'Meera Nair wants to join your airport ride with 2 travellers.',
    createdAt: minutesAgo(20),
    readAt: null,
    relatedListingId: 'lst_offer_airport',
    relatedRequestId: 'req_in_meera',
  },
  {
    id: 'notif_message',
    type: 'NEW_MESSAGE',
    title: 'Karthik replied',
    body: "I'll be at the main gate by 6:15.",
    createdAt: minutesAgo(25),
    readAt: null,
    relatedListingId: 'lst_offer_airport',
  },
  {
    id: 'notif_approved',
    type: 'REQUEST_APPROVED',
    title: "You're in",
    body: 'Priya Sharma approved your request for the Whitefield ride.',
    createdAt: hoursAgo(2),
    readAt: null,
    relatedListingId: 'lst_offer_whitefield',
    relatedRequestId: 'req_out_priya',
  },
  {
    id: 'notif_match',
    type: 'MATCH_SUGGESTION',
    title: '2 students are heading to the airport',
    body: 'Meera Nair and a friend are looking for a shared cab tonight.',
    createdAt: hoursAgo(4),
    readAt: hoursAgo(3),
    relatedListingId: 'lst_look_airport',
  },
  {
    id: 'notif_listing',
    type: 'LISTING_UPDATE',
    title: 'Your ride is in 2 days',
    body: 'The Whitefield ride leaves at 8:30 AM from DSCE Main Gate.',
    createdAt: daysAgo(1),
    readAt: daysAgo(1),
    relatedListingId: 'lst_offer_whitefield',
  },
];

export const unreadNotificationCount = notifications.filter(
  (notification) => notification.readAt == null,
).length;

export const suggestedMatches: MatchSuggestion[] = [
  {
    id: 'match_priya_airport',
    kind: 'OFFER',
    listingId: 'lst_offer_airport_priya',
    score: 94,
    reasons: ['Same destination', 'Leaves within 30 min', '1 seat left'],
  },
  {
    id: 'match_meera_group',
    kind: 'LOOKING_GROUP',
    listingId: 'lst_look_airport',
    score: 88,
    reasons: ['Same destination', 'Flexible by 30 min', 'Potential shared cab'],
  },
  {
    id: 'match_ananya_railway',
    kind: 'OFFER',
    listingId: 'lst_offer_railway',
    score: 76,
    reasons: ['Close to your route', 'Tomorrow afternoon', '2 seats left'],
  },
];

export const activity: ActivityItem[] = [
  {
    id: 'act_request',
    kind: 'REQUEST',
    title: 'Meera requested 2 seats',
    detail: 'Airport ride · today, 6:30 PM',
    createdAt: minutesAgo(20),
    unread: true,
  },
  {
    id: 'act_message',
    kind: 'MESSAGE',
    title: 'Karthik sent a message',
    detail: 'Airport ride · “I’ll be at the main gate by 6:15.”',
    createdAt: minutesAgo(25),
    unread: true,
  },
  {
    id: 'act_match',
    kind: 'MATCH',
    title: 'New match on your route',
    detail: 'Priya is driving to the airport at 6:00 PM',
    createdAt: hoursAgo(2),
  },
  {
    id: 'act_reminder',
    kind: 'REMINDER',
    title: 'Whitefield ride confirmed',
    detail: 'Pickup at DSCE Main Gate · in 2 days, 8:15 AM',
    createdAt: daysAgo(1),
  },
];

export type JourneyRole = 'HOSTING' | 'JOINED';

export interface UpcomingJourney {
  listing: TravelListing;
  role: JourneyRole;
}

/** Listings the user hosts, plus listings they were approved to join. */
export function getUpcomingJourneys(userId: string): UpcomingJourney[] {
  const hosted = listings
    .filter(
      (listing) =>
        listing.creatorId === userId && (listing.status === 'OPEN' || listing.status === 'FULL'),
    )
    .map<UpcomingJourney>((listing) => ({ listing, role: 'HOSTING' }));

  const joinedListingIds = joinRequests
    .filter((request) => request.requesterId === userId && request.status === 'APPROVED')
    .map((request) => request.listingId);

  const joined = listings
    .filter(
      (listing) =>
        joinedListingIds.includes(listing.id) &&
        listing.creatorId !== userId &&
        listing.status !== 'CANCELLED',
    )
    .map<UpcomingJourney>((listing) => ({ listing, role: 'JOINED' }));

  return [...hosted, ...joined].sort((left, right) =>
    `${left.listing.departureDate}T${left.listing.departureTime}`.localeCompare(
      `${right.listing.departureDate}T${right.listing.departureTime}`,
    ),
  );
}

export const currentUser = studentsById[currentUserId] ?? students[0];
