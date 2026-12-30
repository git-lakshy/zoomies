import { render } from '@testing-library/react-native';

import { highlight, RideCard } from '@/components/ride/ride-card';
import { dateOnlyFromOffset } from '@/lib/format';
import type { ListingRecord, LookingListing, OfferListing } from '@/types/domain';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const shared = {
  id: 'ride-1',
  creatorId: 'asha',
  collegeId: 'dsce',
  origin: 'DSCE Main Gate',
  destination: 'Kempegowda International Airport',
  departureDate: dateOnlyFromOffset(3),
  departureTime: '18:30',
  flexibilityMinutes: 15,
  status: 'OPEN' as const,
  createdAt: '2026-12-29T00:00:00Z',
};
const offer: OfferListing = {
  ...shared,
  listingType: 'OFFER',
  transportType: 'PERSONAL_VEHICLE',
  totalSeats: 3,
  seatsAvailable: 2,
  share: 250,
};
const looking: LookingListing = {
  ...shared,
  listingType: 'LOOKING',
  transportPreference: 'EITHER',
  travellerCount: 2,
  budget: null,
};
const record = (listing: ListingRecord['listing'], more: Partial<ListingRecord> = {}) => ({
  listing,
  creator: {
    id: 'asha',
    fullName: 'Asha Rao',
    collegeId: 'dsce',
    verificationStatus: 'VERIFIED' as const,
    createdAt: shared.createdAt,
  },
  interestCount: 0,
  commentCount: 0,
  viewerInterested: false,
  ...more,
});

describe('RideCard', () => {
  it('shows the place, the price, the seats and who is driving', async () => {
    const view = await render(<RideCard record={record(offer)} />);
    expect(view.getByText('Kempegowda Airport')).toBeTruthy();
    expect(view.getByText('₹250')).toBeTruthy();
    expect(view.getByText('2 left')).toBeTruthy();
    expect(view.getByText('Asha Rao')).toBeTruthy();
    expect(view.getByLabelText(/Asha Rao is driving DSCE Main Gate to Kempegowda/)).toBeTruthy();
  });

  it('never reads like a booking when someone is only looking', async () => {
    const view = await render(<RideCard record={record(looking)} />);
    expect(view.getByText('Asha needs 2 seats to')).toBeTruthy();
    expect(view.getByText('Not booked yet')).toBeTruthy();
    expect(view.getByLabelText(/Not a confirmed ride/)).toBeTruthy();
  });

  it('keeps interest as its own button, with the count', async () => {
    const view = await render(
      <RideCard
        record={record(offer, { interestCount: 3, viewerInterested: true })}
        onInterest={() => undefined}
      />,
    );
    expect(view.getByLabelText('Interested, 3')).toBeSelected();
  });
});

describe('highlight', () => {
  it('points out one thing at most', () => {
    expect(highlight(offer)).toBeNull();
    expect(highlight({ ...offer, seatsAvailable: 1 })?.label).toBe('Last seat');
    expect(highlight({ ...offer, share: null })?.label).toBe('Free ride');
  });
});
