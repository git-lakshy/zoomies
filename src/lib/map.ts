import type {
  BoardComment,
  JoinRequestStatus,
  ListingStatus,
  MatchKind,
  MembershipStatus,
  StudentProfile,
  TransportPreference,
  TransportType,
  TravelListing,
  VerificationStatus,
} from '@/types/domain';

export interface ListingRecord {
  listing: TravelListing;
  creator: StudentProfile;
  score: number;
  reasons: string[];
  kind: MatchKind;
  interestCount: number;
  commentCount: number;
  viewerInterested: boolean;
  hot: number;
}

export interface ViewerRequest {
  id: string;
  status: JoinRequestStatus;
  passengerCount: number;
  message: string | null;
  createdAt: string;
}

export interface ListingDetail extends ListingRecord {
  comments: BoardComment[];
  viewerRequest: ViewerRequest | null;
  membership: MembershipStatus | null;
}

export interface InboxThread {
  id: string;
  listingId: string;
  kind: 'RIDE' | 'SUGGESTION';
  origin: string;
  destination: string;
  listingType: 'OFFER' | 'LOOKING';
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
  otherName: string | null;
  isSuggestion: boolean;
}

function asNumber(value: unknown): number | null {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function asText(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value);
  return text.length > 0 ? text : null;
}

export function mapListingPayload(raw: Record<string, unknown>): ListingRecord {
  const listingType = raw.listingType === 'LOOKING' ? 'LOOKING' : 'OFFER';
  const shared = {
    id: String(raw.id),
    creatorId: String(raw.creatorId),
    collegeId: String(raw.collegeId ?? ''),
    origin: String(raw.origin ?? ''),
    originDetail: asText(raw.pickupNotes),
    destination: String(raw.destination ?? ''),
    departureDate: String(raw.departureDate ?? '').slice(0, 10),
    departureTime: String(raw.departureTime ?? '00:00').slice(0, 5),
    flexibilityMinutes: Number(raw.flexibilityMinutes ?? 0),
    notes: asText(raw.notes),
    status: (raw.status as ListingStatus) ?? 'OPEN',
    createdAt: String(raw.createdAt ?? new Date(0).toISOString()),
  };

  const listing: TravelListing =
    listingType === 'OFFER'
      ? {
          ...shared,
          listingType: 'OFFER',
          transportType: (raw.transportType as TransportType) ?? 'PERSONAL_VEHICLE',
          totalSeats: Number(raw.totalSeats ?? raw.seatsAvailable ?? 1),
          seatsAvailable: Number(raw.seatsAvailable ?? 0),
          expectedContribution: asNumber(raw.expectedContribution),
        }
      : {
          ...shared,
          listingType: 'LOOKING',
          transportPreference: (raw.transportType as TransportPreference) ?? 'EITHER',
          travellerCount: Number(raw.travellerCount ?? 1),
          budget: asNumber(raw.budget),
        };

  const reasons = Array.isArray(raw.reasons) ? raw.reasons.map(String) : [];

  return {
    listing,
    creator: {
      id: String(raw.creatorId),
      fullName: String(raw.creatorName ?? 'Student'),
      collegeId: String(raw.collegeId ?? ''),
      avatarUrl: asText(raw.creatorImage),
      course: asText(raw.creatorCourse),
      year: raw.creatorYear == null ? null : Number(raw.creatorYear),
      verificationStatus: (raw.creatorVerification as VerificationStatus) ?? 'VERIFIED',
      createdAt: shared.createdAt,
    },
    score: Number(raw.score ?? 0),
    reasons,
    kind: (raw.kind as MatchKind) ?? (listingType === 'OFFER' ? 'OFFER' : 'LOOKING_STUDENT'),
    interestCount: Number(raw.interestCount ?? 0),
    commentCount: Number(raw.commentCount ?? 0),
    viewerInterested: Boolean(raw.viewerInterested),
    hot: Number(raw.hot ?? 0),
  };
}

export function mapListingRow(row: Record<string, unknown>): TravelListing {
  const listingType = row.listing_type === 'LOOKING' ? 'LOOKING' : 'OFFER';
  const shared = {
    id: String(row.id),
    creatorId: String(row.creator_id),
    collegeId: String(row.college_id ?? ''),
    origin: String(row.origin_label ?? ''),
    originDetail: asText(row.pickup_notes),
    destination: String(row.destination_label ?? ''),
    departureDate: String(row.departure_date ?? '').slice(0, 10),
    departureTime: String(row.departure_time ?? '00:00').slice(0, 5),
    flexibilityMinutes: Number(row.flexibility_minutes ?? 0),
    notes: asText(row.notes),
    status: (row.status as ListingStatus) ?? 'OPEN',
    createdAt: String(row.created_at ?? new Date(0).toISOString()),
  };

  if (listingType === 'OFFER') {
    return {
      ...shared,
      listingType: 'OFFER',
      transportType: (row.transport_type as TransportType) ?? 'PERSONAL_VEHICLE',
      totalSeats: Number(row.total_seats ?? row.seats_available ?? 1),
      seatsAvailable: Number(row.seats_available ?? 0),
      expectedContribution: asNumber(row.expected_contribution),
    };
  }

  return {
    ...shared,
    listingType: 'LOOKING',
    transportPreference: (row.transport_type as TransportPreference) ?? 'EITHER',
    travellerCount: Number(row.traveller_count ?? 1),
    budget: asNumber(row.budget),
  };
}

export function mapDetail(raw: Record<string, unknown>): ListingDetail {
  const base = mapListingPayload(raw);
  const comments = Array.isArray(raw.comments)
    ? raw.comments.map((item) => {
        const comment = item as Record<string, unknown>;
        return {
          id: String(comment.id),
          listingId: base.listing.id,
          authorId: String(comment.authorId),
          authorName: String(comment.authorName ?? 'Student'),
          parentId: asText(comment.parentId),
          body: String(comment.body ?? ''),
          createdAt: String(comment.createdAt ?? ''),
        } satisfies BoardComment;
      })
    : [];

  const requestRaw = raw.viewerRequest as Record<string, unknown> | null;
  const viewerRequest = requestRaw
    ? {
        id: String(requestRaw.id),
        status: requestRaw.status as JoinRequestStatus,
        passengerCount: Number(requestRaw.passengerCount ?? 1),
        message: asText(requestRaw.message),
        createdAt: String(requestRaw.createdAt ?? ''),
      }
    : null;

  return {
    ...base,
    comments,
    viewerRequest,
    membership: (raw.membership as MembershipStatus | null) ?? null,
  };
}

export function mapThread(raw: Record<string, unknown>): InboxThread {
  return {
    id: String(raw.id),
    listingId: String(raw.listingId),
    kind: raw.kind === 'SUGGESTION' ? 'SUGGESTION' : 'RIDE',
    origin: String(raw.origin ?? ''),
    destination: String(raw.destination ?? ''),
    listingType: raw.listingType === 'LOOKING' ? 'LOOKING' : 'OFFER',
    lastBody: asText(raw.lastBody),
    lastAt: asText(raw.lastAt),
    unread: Number(raw.unread ?? 0),
    otherName: asText(raw.otherName),
    isSuggestion: Boolean(raw.isSuggestion),
  };
}
