import { listings, studentsById } from '@/data/mock';
import { dateOnlyFromOffset } from '@/lib/format';
import { buildSearchResults, type RideSearchQuery } from '@/lib/search';

describe('preview search', () => {
  const query: RideSearchQuery = {
    origin: 'DSCE',
    destination: 'Airport',
    date: dateOnlyFromOffset(0),
    flexDays: 1,
    timeWindow: 'ANY',
    travellers: 1,
    transport: 'ANY',
    maxBudget: null,
  };

  it('returns ranked offers and labels looking results as unconfirmed kinds', () => {
    const results = buildSearchResults(query, listings, studentsById);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((result) => result.score >= 0 && result.score <= 100)).toBe(true);
    expect(
      results.some((result) => result.kind === 'OFFER' || result.kind.startsWith('LOOKING')),
    ).toBe(true);
    const looking = results.find((result) => result.kind !== 'OFFER');
    if (looking) expect(looking.listing.listingType).toBe('LOOKING');
  });

  it('drops offers that cannot fit the travellers', () => {
    const crowded = buildSearchResults({ ...query, travellers: 6 }, listings, studentsById);
    expect(
      crowded
        .filter((result) => result.kind === 'OFFER')
        .every((result) => {
          return result.listing.listingType === 'OFFER' && result.listing.seatsAvailable >= 6;
        }),
    ).toBe(true);
  });
});
