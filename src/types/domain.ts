/** Shapes shared by the app. The unions match the enums in supabase/migrations. */

/** OFFER has seats. LOOKING is someone who still needs one. */
export type ListingType = 'OFFER' | 'LOOKING';
export type TransportType = 'PERSONAL_VEHICLE' | 'SHARED_CAB';
export type TransportPreference = TransportType | 'EITHER';
export type ListingStatus = 'OPEN' | 'FULL' | 'CLOSED' | 'CANCELLED' | 'COMPLETED';
export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type MembershipStatus = 'ACTIVE' | 'LEFT' | 'REMOVED';
export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type FeedSort = 'HOT' | 'NEW' | 'LEAVING';
export type FeedType = 'ALL' | ListingType;

export interface StudentProfile {
  id: string;
  fullName: string;
  collegeId: string | null;
  /** Only ever present on your own profile. */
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

interface ListingBase {
  id: string;
  creatorId: string;
  collegeId: string;
  origin: string;
  /** Exact pickup spot, in the poster's words. */
  pickup?: string | null;
  destination: string;
  /** Local date, `YYYY-MM-DD`. */
  departureDate: string;
  /** 24-hour clock, `HH:mm`. */
  departureTime: string;
  flexibilityMinutes: number;
  notes?: string | null;
  status: ListingStatus;
  createdAt: string;
}

export interface OfferListing extends ListingBase {
  listingType: 'OFFER';
  transportType: TransportType;
  totalSeats: number;
  seatsAvailable: number;
  /** Rupees per seat. Null means the host is not asking for money. */
  share: number | null;
}

export interface LookingListing extends ListingBase {
  listingType: 'LOOKING';
  transportPreference: TransportPreference;
  travellerCount: number;
  budget: number | null;
}

export type TravelListing = OfferListing | LookingListing;

export interface BoardComment {
  id: string;
  listingId: string;
  authorId: string;
  authorName: string;
  parentId: string | null;
  body: string;
  createdAt: string;
}

/** A post as it appears in a list, with the person who wrote it. */
export interface ListingRecord {
  listing: TravelListing;
  creator: StudentProfile;
  interestCount: number;
  commentCount: number;
  viewerInterested: boolean;
}

export interface ListingDetail extends ListingRecord {
  comments: BoardComment[];
  viewerRequest: { id: string; status: JoinRequestStatus; passengerCount: number } | null;
  membership: MembershipStatus | null;
}

export interface SeatRequest {
  id: string;
  listingId: string;
  requesterId: string;
  passengerCount: number;
  message: string | null;
  status: JoinRequestStatus;
  createdAt: string;
}

export interface Membership {
  listingId: string;
  seats: number;
  status: MembershipStatus;
}

export interface InboxThread {
  id: string;
  listingId: string;
  origin: string;
  destination: string;
  listingType: ListingType;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
  otherName: string | null;
  /** Two people talking about a trip nobody has agreed to yet. */
  isSuggestion: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface Reaction {
  messageId: string;
  userId: string;
  emoji: string;
}

export interface Note {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  listingId: string | null;
  conversationId: string | null;
}
