import type { RealtimeChannel } from '@supabase/supabase-js';

import { mapProfileRow } from '@/lib/auth';
import { db, rpc, throwDb } from '@/lib/db';
import {
  mapDetail,
  mapListingPayload,
  mapListingRow,
  mapThread,
  type InboxThread,
  type ListingDetail,
  type ListingRecord,
} from '@/lib/map';
import type { FeedSort, JoinRequestStatus, ListingStatus, TravelListing } from '@/types/domain';
import type { RideSearchQuery } from '@/lib/search';

import type { LookingDraft, OfferDraft } from './validation';
import { parseMoney } from './validation';

function records(data: unknown): ListingRecord[] {
  if (!Array.isArray(data)) return [];
  return data.map((item) => mapListingPayload(item as Record<string, unknown>));
}

export async function searchRides(
  query: RideSearchQuery,
  page?: { limit?: number; offset?: number },
): Promise<ListingRecord[]> {
  const data = await rpc<unknown>('search_listings', {
    p_origin: query.origin,
    p_destination: query.destination,
    p_date: query.date,
    p_flex_days: query.flexDays,
    p_time_window: query.timeWindow,
    p_travellers: query.travellers,
    p_transport: query.transport,
    p_max_budget: query.maxBudget,
    p_limit: page?.limit ?? 20,
    p_offset: page?.offset ?? 0,
  });
  return records(data);
}

export async function browseRides(
  sort: FeedSort,
  type: 'ALL' | 'OFFER' | 'LOOKING',
  query: string,
  page?: {
    limit?: number;
    offset?: number;
    before?: string | null;
    hot?: number | null;
    beforeId?: string | null;
  },
): Promise<ListingRecord[]> {
  const data = await rpc<unknown>('browse_listings', {
    p_sort: sort,
    p_type: type,
    p_query: query,
    p_limit: page?.limit ?? 20,
    p_offset: page?.offset ?? 0,
    p_before: page?.before ?? null,
    p_hot: page?.hot ?? null,
    p_before_id: page?.beforeId ?? null,
  });
  return records(data);
}

export async function suggestMatches(listingId: string): Promise<ListingRecord[]> {
  const data = await rpc<unknown>('suggest_matches', { p_listing_id: listingId });
  return records(data);
}

export async function loadListing(id: string): Promise<ListingDetail | null> {
  const data = await rpc<Record<string, unknown> | null>('listing_detail', { p_id: id });
  if (!data) return null;
  return mapDetail(data);
}

export async function publishOffer(draft: OfferDraft): Promise<string> {
  return rpc<string>('publish_offer', {
    p_transport: draft.transport,
    p_origin: draft.origin.trim(),
    p_destination: draft.destination.trim(),
    p_date: draft.date,
    p_time: draft.time,
    p_flexibility: draft.flexibility,
    p_seats: draft.seats,
    p_contribution: parseMoney(draft.contribution),
    p_pickup: draft.pickup,
    p_notes: draft.notes,
  });
}

export async function publishLooking(draft: LookingDraft): Promise<string> {
  return rpc<string>('publish_looking', {
    p_transport: draft.transport,
    p_origin: draft.origin.trim(),
    p_destination: draft.destination.trim(),
    p_date: draft.date,
    p_time: draft.time,
    p_flexibility: draft.flexibility,
    p_travellers: draft.travellers,
    p_budget: parseMoney(draft.budget),
    p_pickup: draft.pickup,
    p_notes: draft.notes,
  });
}

export async function requestSeat(
  listingId: string,
  passengerCount: number,
  message: string,
): Promise<string> {
  return rpc<string>('request_to_join', {
    p_listing_id: listingId,
    p_passenger_count: passengerCount,
    p_message: message,
  });
}

export async function respondToRequest(requestId: string, approve: boolean): Promise<void> {
  await rpc('respond_to_request', { p_request_id: requestId, p_approve: approve });
}

export async function cancelRequest(requestId: string): Promise<void> {
  await rpc('cancel_request', { p_request_id: requestId });
}

export async function leaveRide(listingId: string): Promise<void> {
  await rpc('leave_ride', { p_listing_id: listingId });
}

export async function setListingStatus(listingId: string, status: ListingStatus): Promise<void> {
  await rpc('set_listing_status', { p_listing_id: listingId, p_status: status });
}

export async function expressInterest(listingId: string): Promise<string> {
  return rpc<string>('express_interest', { p_listing_id: listingId });
}

export async function toggleInterest(
  listingId: string,
  on: boolean,
  userId: string,
): Promise<void> {
  const client = db();
  if (on) {
    const { error } = await client
      .from('listing_interest')
      .insert({ listing_id: listingId, user_id: userId });
    if (error) throwDb(error);
    return;
  }
  const { error } = await client
    .from('listing_interest')
    .delete()
    .eq('listing_id', listingId)
    .eq('user_id', userId);
  if (error) throwDb(error);
}

export async function addComment(
  listingId: string,
  authorId: string,
  body: string,
  parentId?: string | null,
) {
  const { error } = await db()
    .from('listing_comments')
    .insert({
      listing_id: listingId,
      author_id: authorId,
      body: body.trim(),
      parent_id: parentId ?? null,
    });
  if (error) throwDb(error);
}

export interface RideRequestRow {
  id: string;
  listingId: string;
  requesterId: string;
  passengerCount: number;
  message: string | null;
  status: JoinRequestStatus;
  createdAt: string;
}

export interface MembershipRow {
  listingId: string;
  seatsReserved: number;
  status: string;
}

export async function loadOwnedListings(userId: string): Promise<TravelListing[]> {
  const { data, error } = await db()
    .from('travel_listings')
    .select('*')
    .eq('creator_id', userId)
    .order('departure_date', { ascending: true });
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map(mapListingRow);
}

export async function loadMyRequests(): Promise<RideRequestRow[]> {
  const { data, error } = await db()
    .from('join_requests')
    .select('id, listing_id, requester_id, passenger_count, message, status, created_at')
    .order('created_at', { ascending: false });
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    listingId: String(row.listing_id),
    requesterId: String(row.requester_id),
    passengerCount: Number(row.passenger_count ?? 1),
    message: row.message == null ? null : String(row.message),
    status: row.status as JoinRequestStatus,
    createdAt: String(row.created_at),
  }));
}

export async function loadMyMemberships(userId: string): Promise<MembershipRow[]> {
  const { data, error } = await db()
    .from('ride_members')
    .select('listing_id, seats_reserved, membership_status')
    .eq('user_id', userId);
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    listingId: String(row.listing_id),
    seatsReserved: Number(row.seats_reserved ?? 1),
    status: String(row.membership_status),
  }));
}

export async function loadListingsByIds(ids: string[]): Promise<TravelListing[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db().from('travel_listings').select('*').in('id', ids);
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map(mapListingRow);
}

export async function loadActiveMemberNames(listingId: string): Promise<string[]> {
  const { data, error } = await db()
    .from('ride_members')
    .select('user_id')
    .eq('listing_id', listingId)
    .eq('membership_status', 'ACTIVE');
  if (error) throwDb(error);
  const ids = (data ?? []).map((row) => String((row as { user_id: string }).user_id));
  const people = await loadStudents(ids);
  return people.map((person) => person.fullName.split(/\s+/)[0] ?? person.fullName);
}

export async function loadStudents(ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await db()
    .from('student_cards')
    .select(
      'id, full_name, email, college_id, profile_image, course, year, bio, verification_status, created_at, show_course, show_year',
    )
    .in('id', ids);
  if (error) throwDb(error);
  return ((data ?? []) as Parameters<typeof mapProfileRow>[0][]).map(mapProfileRow);
}

export async function loadInbox(): Promise<InboxThread[]> {
  const data = await rpc<unknown>('inbox');
  if (!Array.isArray(data)) return [];
  return data.map((item) => mapThread(item as Record<string, unknown>));
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export async function loadMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await db()
    .from('messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    conversationId: String(row.conversation_id),
    senderId: String(row.sender_id),
    body: String(row.body),
    createdAt: String(row.created_at),
  }));
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
): Promise<void> {
  const { error } = await db().from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body: body.trim(),
  });
  if (error) throwDb(error);
}

const unreadRefreshers = new Set<() => void>();

export function subscribeUnreadRefresh(onChange: () => void): () => void {
  unreadRefreshers.add(onChange);
  return () => {
    unreadRefreshers.delete(onChange);
  };
}

export async function markConversationRead(conversationId: string, userId: string): Promise<void> {
  const { error } = await db()
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throwDb(error);
  for (const refresh of unreadRefreshers) refresh();
}

export interface NoteRow {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  listingId: string | null;
  requestId: string | null;
  conversationId: string | null;
}

export async function loadNotifications(): Promise<NoteRow[]> {
  const { data, error } = await db()
    .from('notifications')
    .select(
      'id, type, title, body, created_at, read_at, related_listing_id, related_request_id, related_conversation_id',
    )
    .order('created_at', { ascending: false })
    .limit(80);
  if (error) throwDb(error);
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    type: String(row.type),
    title: String(row.title),
    body: String(row.body),
    createdAt: String(row.created_at),
    readAt: row.read_at == null ? null : String(row.read_at),
    listingId: row.related_listing_id == null ? null : String(row.related_listing_id),
    requestId: row.related_request_id == null ? null : String(row.related_request_id),
    conversationId:
      row.related_conversation_id == null ? null : String(row.related_conversation_id),
  }));
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await db()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throwDb(error);
}

export async function markAllNotificationsRead(): Promise<void> {
  const { error } = await db()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  if (error) throwDb(error);
}

export function subscribeNotifications(userId: string, onChange: () => void): () => void {
  const client = db();
  const channel: RealtimeChannel = client
    .channel(`zoomies-notes-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

export async function loadConversationMembers(conversationId: string): Promise<string[]> {
  const { data, error } = await db()
    .from('conversation_members')
    .select('user_id')
    .eq('conversation_id', conversationId);
  if (error) throwDb(error);
  return ((data ?? []) as { user_id: string }[]).map((row) => String(row.user_id));
}

export function subscribeTable(
  table: 'messages' | 'notifications',
  onChange: () => void,
  filter?: string,
): () => void {
  const client = db();
  const channel: RealtimeChannel = client
    .channel(`zoomies-${table}-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table, ...(filter ? { filter } : {}) },
      () => onChange(),
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

export async function updateProfile(input: {
  fullName: string;
  course: string;
  year: number | null;
  bio: string;
  avatarUrl: string;
  showCourse: boolean;
  showYear: boolean;
}): Promise<void> {
  const { error } = await db()
    .from('profiles')
    .update({
      full_name: input.fullName.trim(),
      course: input.course.trim() || null,
      year: input.year,
      bio: input.bio.trim() || null,
      profile_image: input.avatarUrl.trim() || null,
      show_course: input.showCourse,
      show_year: input.showYear,
    })
    .eq('id', (await db().auth.getUser()).data.user?.id ?? '');
  if (error) throwDb(error);
}

export async function loadBlocks(): Promise<{ id: string; name: string; createdAt: string }[]> {
  const { data, error } = await db()
    .from('blocked_names')
    .select('id, full_name, created_at')
    .order('created_at', { ascending: false });
  if (error) throwDb(error);
  return ((data ?? []) as { id: string; full_name: string; created_at: string }[]).map((row) => ({
    id: row.id,
    name: row.full_name,
    createdAt: row.created_at,
  }));
}

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  const { error } = await db()
    .from('blocks')
    .insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error) throwDb(error);
}

export async function unblockUser(blockedId: string): Promise<void> {
  const { error } = await db().from('blocks').delete().eq('blocked_id', blockedId);
  if (error) throwDb(error);
}

export async function reportUser(input: {
  reporterId: string;
  reportedUserId: string;
  listingId?: string | null;
  reason: string;
  description: string;
}): Promise<void> {
  const { error } = await db()
    .from('reports')
    .insert({
      reporter_id: input.reporterId,
      reported_user_id: input.reportedUserId,
      listing_id: input.listingId ?? null,
      reason: input.reason,
      description: input.description.trim() || null,
    });
  if (error) throwDb(error);
}

export async function unreadCounts(): Promise<{ messages: number; notes: number }> {
  const data = await rpc<{ messages?: number; notes?: number } | null>('unread_counts');
  return {
    messages: Number(data?.messages ?? 0),
    notes: Number(data?.notes ?? 0),
  };
}
