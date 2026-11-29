/**
 * Core domain vocabulary. These unions mirror the database enums and CHECK
 * constraints that will be created in Phase 3 — keep them in sync.
 */

/** Transportation is available (OFFER) vs. intent without a confirmed ride (LOOKING). */
export type ListingType = 'OFFER' | 'LOOKING';

export type TransportType = 'PERSONAL_VEHICLE' | 'SHARED_CAB';

/** Used only on LOOKING listings. */
export type TransportPreference = 'PERSONAL_VEHICLE' | 'SHARED_CAB' | 'EITHER';

export type ListingStatus = 'OPEN' | 'FULL' | 'CLOSED' | 'CANCELLED' | 'COMPLETED';

export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

/**
 * How a search result is presented. LOOKING results are never rendered as
 * confirmed transport — they are either a single student or a potential group.
 */
export type MatchKind = 'OFFER' | 'LOOKING_STUDENT' | 'LOOKING_GROUP';

export interface College {
  id: string;
  name: string;
  city: string;
  /** e.g. ['dsce.edu.in'] — stored in the DB, never hard-coded in the app. */
  emailDomains: string[];
}

/** One student shape for the database row, the session and the demo preview. */
export interface StudentProfile {
  id: string;
  fullName: string;
  collegeId: string | null;
  /** Present only on the signed-in student's own profile. */
  email?: string | null;
  avatarUrl?: string | null;
  course?: string | null;
  year?: number | null;
  bio?: string | null;
  verificationStatus: VerificationStatus;
  createdAt: string;
  showCourse?: boolean;
  showYear?: boolean;
}

/** Fields shared by OFFER and LOOKING listings. */
export interface TravelListingBase {
  id: string;
  creatorId: string;
  collegeId: string;
  origin: string;
  originDetail?: string | null;
  destination: string;
  destinationDetail?: string | null;
  /** ISO date, `YYYY-MM-DD`. Kept separate from the clock time. */
  departureDate: string;
  /** 24-hour clock, `HH:mm`. */
  departureTime: string;
  flexibilityMinutes: number;
  notes?: string | null;
  status: ListingStatus;
  createdAt: string;
  distanceKm?: number | null;
}

/** Transportation is available. Must always carry seat information. */
export interface OfferListing extends TravelListingBase {
  listingType: 'OFFER';
  transportType: TransportType;
  totalSeats: number;
  seatsAvailable: number;
  expectedContribution?: number | null;
}

/** Intent to travel without confirmed transportation. Must carry a traveller count. */
export interface LookingListing extends TravelListingBase {
  listingType: 'LOOKING';
  transportPreference: TransportPreference;
  travellerCount: number;
  budget?: number | null;
}

export type TravelListing = OfferListing | LookingListing;

export interface JoinRequest {
  id: string;
  listingId: string;
  requesterId: string;
  passengerCount: number;
  message?: string | null;
  status: JoinRequestStatus;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  participantIds: string[];
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  /** LOOKING↔LOOKING coordination. Never presented as a confirmed ride. */
  isSuggestion: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt?: string | null;
}

export type NotificationType =
  | 'REQUEST_RECEIVED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'NEW_MESSAGE'
  | 'LISTING_UPDATE'
  | 'MATCH_SUGGESTION';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  readAt?: string | null;
  relatedListingId?: string | null;
  relatedRequestId?: string | null;
  relatedConversationId?: string | null;
}

export interface BoardComment {
  id: string;
  listingId: string;
  authorId: string;
  authorName: string;
  parentId?: string | null;
  body: string;
  createdAt: string;
}

export type FeedSort = 'HOT' | 'NEW' | 'LEAVING';

export type MembershipStatus = 'ACTIVE' | 'LEFT' | 'REMOVED';

/** A ranked discovery result. The listing itself carries OFFER vs. LOOKING. */
export interface MatchSuggestion {
  id: string;
  kind: MatchKind;
  listingId: string;
  /** 0–100, explainable. Never used to auto-confirm anything. */
  score: number;
  reasons: string[];
}

export type ActivityKind = 'REQUEST' | 'MATCH' | 'MESSAGE' | 'REMINDER' | 'LISTING';

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  createdAt: string;
  unread?: boolean;
}
