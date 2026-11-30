import { render } from '@testing-library/react-native';

import { RideRow } from '@/components/listing/ride-row';
import type { TravelListing } from '@/types/domain';

const offer: TravelListing = {
  id: 'ride-1',
  creatorId: 'student-1',
  collegeId: 'college',
  listingType: 'OFFER',
  transportType: 'PERSONAL_VEHICLE',
  origin: 'DSCE Main Gate',
  destination: 'Kempegowda Airport',
  departureDate: '2026-11-30',
  departureTime: '18:30',
  flexibilityMinutes: 15,
  status: 'OPEN',
  createdAt: '2026-11-29T00:00:00Z',
  totalSeats: 3,
  seatsAvailable: 2,
  expectedContribution: 250,
};

describe('RideRow', () => {
  it('shows the route, the seats, and the fare', async () => {
    const view = await render(<RideRow listing={offer} name="Aanya Rao" />);
    expect(view.getByText(/DSCE Main Gate/)).toBeTruthy();
    expect(view.getByText(/2\/3 seats/)).toBeTruthy();
    expect(view.getByText('₹250')).toBeTruthy();
  });

  it('labels a looking post as unconfirmed', async () => {
    const view = await render(
      <RideRow
        listing={{
          id: offer.id,
          creatorId: offer.creatorId,
          collegeId: offer.collegeId,
          listingType: 'LOOKING',
          transportPreference: 'EITHER',
          origin: offer.origin,
          destination: offer.destination,
          departureDate: offer.departureDate,
          departureTime: offer.departureTime,
          flexibilityMinutes: offer.flexibilityMinutes,
          status: 'OPEN',
          createdAt: offer.createdAt,
          travellerCount: 2,
          budget: null,
        }}
      />,
    );
    expect(view.getByText(/Not a confirmed ride/)).toBeTruthy();
  });

  it('labels interest by state and keeps the count in the button name', async () => {
    const idle = await render(
      <RideRow listing={offer} name="Aanya Rao" interest={2} onInterest={() => undefined} />,
    );
    expect(idle.getByText("I'm interested")).toBeTruthy();
    expect(idle.getByLabelText("I'm interested, 2 interested")).toBeTruthy();

    const on = await render(
      <RideRow
        listing={offer}
        name="Aanya Rao"
        interest={3}
        interested
        onInterest={() => undefined}
      />,
    );
    expect(on.getByText('Interested')).toBeTruthy();
    expect(on.getByLabelText('Interested, 3 interested')).toBeTruthy();
  });
});
