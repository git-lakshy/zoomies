/**
 * DEVELOPMENT-ONLY search heuristics for Phase 2.
 *
 * This is a small, explainable client-side matcher used against the fictional
 * mock data. It deliberately mirrors the *shape* of the future server contract
 * (ranked results + human-readable reasons) but it is not a real matching
 * engine. Phase 3 replaces this with a Supabase RPC; do not treat these scores
 * as production ranking.
 */

import { resolvePlace } from '@/constants/places';
import { dateOnlyFromOffset, parseDateOnly } from '@/lib/format';
import type { MatchKind, StudentProfile, TravelListing } from '@/types/domain';

export type TimeWindow = 'ANY' | 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
export type TransportFilter = 'ANY' | 'PERSONAL_VEHICLE' | 'SHARED_CAB';
export type ResultSort = 'MATCH' | 'TIME';

export interface RideSearchQuery {
  origin: string;
  destination: string;
  /** ISO calendar date, `YYYY-MM-DD`. */
  date: string;
  /** 0 = exact date only, 1 = include the day either side. */
  flexDays: number;
  timeWindow: TimeWindow;
  travellers: number;
  transport: TransportFilter;
  maxBudget: number | null;
}

export interface RideSearchResult {
  listing: TravelListing;
  kind: MatchKind;
  /** 0–100, explainable mock score. */
  score: number;
  reasons: string[];
}

export const DEFAULT_SEARCH_QUERY: RideSearchQuery = {
  origin: 'DSCE Main Gate',
  destination: 'Kempegowda International Airport',
  date: dateOnlyFromOffset(0),
  flexDays: 0,
  timeWindow: 'ANY',
  travellers: 1,
  transport: 'ANY',
  maxBudget: null,
};

export const TIME_WINDOW_OPTIONS: { value: TimeWindow; label: string }[] = [
  { value: 'ANY', label: 'Any time' },
  { value: 'MORNING', label: 'Morning' },
  { value: 'AFTERNOON', label: 'Afternoon' },
  { value: 'EVENING', label: 'Evening' },
  { value: 'NIGHT', label: 'Night' },
];

export const TRANSPORT_FILTER_OPTIONS: { value: TransportFilter; label: string }[] = [
  { value: 'ANY', label: 'Any transport' },
  { value: 'PERSONAL_VEHICLE', label: 'Personal vehicle' },
  { value: 'SHARED_CAB', label: 'Shared cab' },
];

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isTimeWindow(value: string | undefined): value is TimeWindow {
  return (
    value === 'ANY' ||
    value === 'MORNING' ||
    value === 'AFTERNOON' ||
    value === 'EVENING' ||
    value === 'NIGHT'
  );
}

function isTransportFilter(value: string | undefined): value is TransportFilter {
  return value === 'ANY' || value === 'PERSONAL_VEHICLE' || value === 'SHARED_CAB';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Parse route params into a safe query, falling back to the demo defaults. */
export function parseSearchQuery(params: RawParams): RideSearchQuery {
  const rawDate = first(params.date);
  const rawTravellers = Number.parseInt(first(params.travellers) ?? '1', 10);
  const rawBudget = Number(first(params.budget) ?? '');

  return {
    origin: first(params.origin)?.trim() || DEFAULT_SEARCH_QUERY.origin,
    destination: first(params.destination)?.trim() || DEFAULT_SEARCH_QUERY.destination,
    date: rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : dateOnlyFromOffset(0),
    flexDays: first(params.flex) === '1' ? 1 : 0,
    timeWindow: isTimeWindow(first(params.window)) ? (first(params.window) as TimeWindow) : 'ANY',
    travellers: Number.isFinite(rawTravellers) ? clamp(rawTravellers, 1, 6) : 1,
    transport: isTransportFilter(first(params.transport))
      ? (first(params.transport) as TransportFilter)
      : 'ANY',
    maxBudget: Number.isFinite(rawBudget) && rawBudget > 0 ? Math.round(rawBudget) : null,
  };
}

/** Route params for `/search-results`. */
export function toSearchParams(query: RideSearchQuery): Record<string, string> {
  return {
    origin: query.origin,
    destination: query.destination,
    date: query.date,
    flex: query.flexDays > 0 ? '1' : '0',
    window: query.timeWindow,
    travellers: String(query.travellers),
    transport: query.transport,
    ...(query.maxBudget != null ? { budget: String(query.maxBudget) } : {}),
  };
}

/** Human label for a time window. */
export function timeWindowLabel(window: TimeWindow): string {
  switch (window) {
    case 'MORNING':
      return 'Morning · 5 AM–12 PM';
    case 'AFTERNOON':
      return 'Afternoon · 12–5 PM';
    case 'EVENING':
      return 'Evening · 5–10 PM';
    case 'NIGHT':
      return 'Night · 10 PM–5 AM';
    case 'ANY':
    default:
      return 'Any time of day';
  }
}

/** Human label for the transport filter. */
export function transportFilterLabel(filter: TransportFilter): string {
  switch (filter) {
    case 'PERSONAL_VEHICLE':
      return 'Personal vehicle';
    case 'SHARED_CAB':
      return 'Shared cab';
    case 'ANY':
    default:
      return 'Any transport';
  }
}

/** Whether a listing fits a transport filter. LOOKING "either" fits both. */
export function listingMatchesTransport(listing: TravelListing, filter: TransportFilter): boolean {
  if (filter === 'ANY') return true;
  if (listing.listingType === 'OFFER') return listing.transportType === filter;
  return listing.transportPreference === filter || listing.transportPreference === 'EITHER';
}

/** Is a 24-hour clock time inside the selected window? */
export function inTimeWindow(time: string, window: TimeWindow): boolean {
  if (window === 'ANY') return true;
  const hour = Number.parseInt(time.split(':')[0] ?? '0', 10);
  if (!Number.isFinite(hour)) return false;

  switch (window) {
    case 'MORNING':
      return hour >= 5 && hour < 12;
    case 'AFTERNOON':
      return hour >= 12 && hour < 17;
    case 'EVENING':
      return hour >= 17 && hour < 22;
    case 'NIGHT':
      return hour >= 22 || hour < 5;
    default:
      return true;
  }
}

type MatchLevel = 'exact' | 'partial' | 'none';

const STOPWORDS = new Set([
  'the',
  'and',
  'from',
  'to',
  'at',
  'near',
  'main',
  'gate',
  'city',
  'terminal',
  'departures',
  'drop',
  'off',
  'side',
  'entrance',
]);

/** A few route nicknames so the demo feels realistic without a maps service. */
const SYNONYMS: Record<string, string[]> = {
  airport: ['kempegowda', 'kia'],
  kia: ['airport', 'kempegowda'],
  railway: ['ksr', 'station', 'majestic'],
  station: ['railway', 'ksr', 'majestic'],
  majestic: ['ksr', 'railway', 'station'],
  mysore: ['mysuru'],
  mysuru: ['mysore'],
  ecity: ['electronic'],
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(value: string): string[] {
  const all = normalize(value)
    .split(' ')
    .filter((token) => token.length >= 2);
  const meaningful = all.filter((token) => token.length >= 3 && !STOPWORDS.has(token));
  return meaningful.length > 0 ? meaningful : all;
}

function expanded(token: string): string[] {
  return [token, ...(SYNONYMS[token] ?? [])];
}

/** Loose text matching: exact phrase, then shared tokens / known nicknames. */
function matchText(query: string, target: string): MatchLevel {
  const leftId = resolvePlace(query);
  const rightId = resolvePlace(target);
  if (leftId && leftId === rightId) return 'exact';
  const left = normalize(query);
  const right = normalize(target);
  if (!left || !right) return 'none';
  if (left === right || right.includes(left) || left.includes(right)) return 'exact';

  const leftTokens = tokenize(left);
  const rightTokens = new Set(tokenize(right));
  if (leftTokens.length === 0 || rightTokens.size === 0) return 'none';

  const overlaps = leftTokens.some((token) =>
    expanded(token).some((candidate) => rightTokens.has(candidate)),
  );
  return overlaps ? 'partial' : 'none';
}

function daysBetween(from: string, to: string): number {
  return Math.round((parseDateOnly(to).getTime() - parseDateOnly(from).getTime()) / 86_400_000);
}

function departureKey(listing: TravelListing): string {
  return `${listing.departureDate}T${listing.departureTime}`;
}

function kindOf(listing: TravelListing): MatchKind {
  if (listing.listingType === 'OFFER') return 'OFFER';
  const isSharedCabGroup =
    listing.travellerCount >= 2 && listing.transportPreference !== 'PERSONAL_VEHICLE';
  return isSharedCabGroup ? 'LOOKING_GROUP' : 'LOOKING_STUDENT';
}

/**
 * Rank mock listings against a search query.
 *
 * Hard filters: OPEN status, destination compatibility, date (+ flexibility),
 * time window, enough seats, and the optional budget. Everything else becomes
 * an explainable reason and score contribution.
 */
export function buildSearchResults(
  query: RideSearchQuery,
  sourceListings: TravelListing[],
  creators: Record<string, StudentProfile>,
): RideSearchResult[] {
  const results: RideSearchResult[] = [];

  for (const listing of sourceListings) {
    if (listing.status !== 'OPEN') continue;

    const destinationMatch = matchText(query.destination, listing.destination);
    if (destinationMatch === 'none') continue;

    const dateDiff = Math.abs(daysBetween(query.date, listing.departureDate));
    if (dateDiff > query.flexDays) continue;

    if (!inTimeWindow(listing.departureTime, query.timeWindow)) continue;

    if (listing.listingType === 'OFFER') {
      if (listing.seatsAvailable < query.travellers) continue;
      if (
        query.maxBudget != null &&
        listing.expectedContribution != null &&
        listing.expectedContribution > query.maxBudget
      ) {
        continue;
      }
    }

    const reasons: string[] = [];
    let score = 0;

    if (destinationMatch === 'exact') {
      score += 40;
      reasons.push('Same destination');
    } else {
      score += 26;
      reasons.push('Close to your destination');
    }

    const originMatch = matchText(query.origin, listing.origin);
    if (originMatch === 'exact') {
      score += 15;
      reasons.push('Same pickup point');
    } else if (originMatch === 'partial') {
      score += 8;
      reasons.push('Pickup nearby');
    } else {
      reasons.push('Pickup may differ');
    }

    if (dateDiff === 0) {
      score += 10;
      reasons.push('Same day');
    } else {
      score += 6;
      reasons.push('Within your flexible dates');
    }

    if (query.timeWindow !== 'ANY') {
      score += 10;
      reasons.push(
        `Fits your ${timeWindowLabel(query.timeWindow).split(' · ')[0]?.toLowerCase()} window`,
      );
    }

    if (listing.listingType === 'OFFER') {
      score += 10;
      reasons.push(
        listing.seatsAvailable === 1 ? '1 seat left' : `${listing.seatsAvailable} seats left`,
      );
      if (listing.expectedContribution == null) {
        score += 5;
        reasons.push('No contribution expected');
      } else if (query.maxBudget != null && listing.expectedContribution <= query.maxBudget) {
        score += 5;
        reasons.push('Within your budget');
      }
    } else {
      if (listing.travellerCount >= 2) {
        score += 8;
        reasons.push('Potential shared cab');
      } else {
        score += 6;
        reasons.push('Also looking for a ride');
      }
    }

    if (query.transport !== 'ANY' && listingMatchesTransport(listing, query.transport)) {
      score += 5;
      reasons.push(query.transport === 'SHARED_CAB' ? 'Shared cab' : 'Personal vehicle');
    }

    if (creators[listing.creatorId]?.verificationStatus === 'VERIFIED') {
      score += 5;
      reasons.push('Verified student');
    }

    results.push({
      listing,
      kind: kindOf(listing),
      score: Math.min(100, score),
      reasons: reasons.slice(0, 5),
    });
  }

  return results.sort(
    (left, right) =>
      right.score - left.score ||
      departureKey(left.listing).localeCompare(departureKey(right.listing)),
  );
}

/** Sort already-ranked results by match score or departure time. */
export function sortSearchResults(
  results: RideSearchResult[],
  sort: ResultSort,
): RideSearchResult[] {
  return [...results].sort((left, right) => {
    if (sort === 'TIME') {
      const byTime = departureKey(left.listing).localeCompare(departureKey(right.listing));
      if (byTime !== 0) return byTime;
    }
    return (
      right.score - left.score ||
      departureKey(left.listing).localeCompare(departureKey(right.listing))
    );
  });
}
