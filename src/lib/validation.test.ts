import {
  firstError,
  validateJoin,
  validateOffer,
  validatePassword,
  validateReport,
} from '@/lib/validation';

const now = new Date(2026, 10, 29, 12, 0, 0);

function offer(overrides: Partial<Parameters<typeof validateOffer>[0]> = {}) {
  return {
    transport: 'PERSONAL_VEHICLE' as const,
    origin: 'DSCE Main Gate',
    destination: 'Airport',
    date: '2026-11-30',
    time: '18:30',
    flexibility: 15,
    seats: 2,
    contribution: '250',
    pickup: 'Gate',
    notes: '',
    ...overrides,
  };
}

describe('offer validation', () => {
  it('accepts a normal offer', () => {
    expect(firstError(validateOffer(offer(), now))).toBeUndefined();
  });

  it('rejects the same place twice', () => {
    expect(validateOffer(offer({ destination: 'dsce main gate' }), now).destination).toMatch(
      /same place/i,
    );
  });

  it('rejects a departure that already passed', () => {
    expect(validateOffer(offer({ date: '2026-11-29', time: '08:00' }), now).when).toMatch(
      /already gone/i,
    );
  });

  it('rejects six-plus seats and a blank place', () => {
    const errors = validateOffer(offer({ seats: 7, origin: ' ' }), now);
    expect(errors.seats).toBeTruthy();
    expect(errors.origin).toBeTruthy();
  });
});

describe('join and account checks', () => {
  it('stops a request larger than the seats left', () => {
    expect(validateJoin(3, 1, 'ok').seats).toMatch(/1 left/);
  });

  it('requires a known report reason and matching passwords', () => {
    expect(validateReport('NOPE', '').reason).toBeTruthy();
    expect(validatePassword('short', 'short').password).toBeTruthy();
    expect(validatePassword('longenough', 'other').confirm).toBeTruthy();
  });
});
