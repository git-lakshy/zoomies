import { api, setSignedIn } from '@/lib/api';
import { dateOnlyFromOffset } from '@/lib/format';
import { loadHome, loadRide, loadStudentPage, loadTrips } from '@/lib/pages';
import { previewProfile } from '@/lib/preview';
import type { RideSearch } from '@/lib/search';

jest.mock('@/lib/supabase', () => ({
  requireSupabaseClient: () => {
    throw new Error('the preview must never reach the server');
  },
  getSupabaseClient: () => null,
}));

const search: RideSearch = {
  origin: 'DSCE',
  destination: 'KIA',
  date: dateOnlyFromOffset(1),
  flexDays: 1,
  timeWindow: 'ANY',
  travellers: 1,
  transport: 'ANY',
  maxBudget: null,
};

describe('the signed-out preview', () => {
  beforeAll(() => setSignedIn(false));

  it('finds rides by nickname and leaves out your own', async () => {
    const rows = await api().searchRides(search);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => /Airport/.test(row.listing.destination))).toBe(true);
    expect(rows.some((row) => row.creator.id === previewProfile().id)).toBe(false);
  });

  it('only offers cars that fit everyone', async () => {
    const rows = await api().searchRides({ ...search, travellers: 6 });
    expect(rows.every((row) => row.listing.listingType === 'LOOKING')).toBe(true);
  });

  it('gives Home a next ride, a request to answer and rides that have not left', async () => {
    const home = await loadHome(previewProfile());
    expect(home.next?.past).toBe(false);
    expect(home.asks).toHaveLength(1);
    expect(home.leaving.length).toBeGreaterThan(2);
  });

  it('moves a request from asked to withdrawn', async () => {
    const me = previewProfile();
    const request = await api().requestSeat('r4', 2, 'Two bags');
    expect((await loadRide('r4', me))?.detail.viewerRequest).toMatchObject({
      status: 'PENDING',
      passengerCount: 2,
    });
    expect((await loadTrips(me)).trips.some((trip) => trip.role === 'ASKED')).toBe(true);
    await api().cancelRequest(request);
    expect((await loadTrips(me)).trips.some((trip) => trip.role === 'ASKED')).toBe(false);
  });

  it('refuses more seats than there are', async () => {
    await expect(api().requestSeat('r1', 3, '')).rejects.toThrow(/seats/);
  });

  it('gives the seat and opens the chat when a host says yes', async () => {
    await api().respondToRequest('q1', true);
    const ride = await loadRide('m1', previewProfile());
    expect(ride?.riders.map((person) => person.id)).toContain('sneha');
    expect(ride?.asks).toHaveLength(0);
    expect(ride?.chatId).toBe('t1');
  });

  it('counts a profile from finished rides only', async () => {
    const page = await loadStudentPage('priya');
    expect(page?.hosted).toBe(9);
    expect(page?.usual).toMatch(/Airport/);
    expect(page?.upcoming.map((listing) => listing.id)).toEqual(['r1']);
  });

  it('hides a blocked student everywhere', async () => {
    await api().blockUser('me', 'karthik');
    const board = await api().browseRides('NEW', 'ALL', '');
    expect(board.some((row) => row.creator.id === 'karthik')).toBe(false);
    expect((await api().loadInbox()).some((thread) => thread.id === 't1')).toBe(false);
    await api().unblockUser('karthik');
  });
});
