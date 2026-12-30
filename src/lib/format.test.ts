import {
  clock,
  dayLabel,
  fullDay,
  hasLeft,
  leavesIn,
  listNames,
  money,
  ordinal,
  studyLine,
  timeAgo,
} from '@/lib/format';

const now = new Date(2026, 11, 30, 10, 0);
const ride = (departureDate: string, departureTime: string) => ({ departureDate, departureTime });

describe('words for time', () => {
  it('names nearby days and dates the rest', () => {
    expect(dayLabel('2026-12-30', now)).toBe('Today');
    expect(dayLabel('2026-12-31', now)).toBe('Tomorrow');
    expect(dayLabel('2027-01-02', now)).toBe('Saturday');
    expect(dayLabel('2027-01-20', now)).toBe('20 Jan');
  });

  it('does not say the weekday twice', () => {
    expect(fullDay('2026-12-31', now)).toBe('Tomorrow, Thu 31 Dec');
    expect(fullDay('2027-01-02', now)).toBe('Saturday, 2 Jan');
    expect(fullDay('2027-01-20', now)).toBe('Wed 20 Jan');
  });

  it('writes clock times', () => {
    expect(clock('00:05')).toBe('12:05 AM');
    expect(clock('12:00')).toBe('12:00 PM');
    expect(clock('18:30')).toBe('6:30 PM');
  });

  it('counts down only when a ride is close', () => {
    expect(leavesIn(ride('2026-12-30', '10:40'), now)).toBe('in 40 min');
    expect(leavesIn(ride('2026-12-30', '12:30'), now)).toBe('in 2 h 30 min');
    expect(leavesIn(ride('2026-12-31', '10:00'), now)).toBeNull();
    expect(leavesIn(ride('2026-12-30', '09:00'), now)).toBeNull();
  });

  it('knows when a ride has left', () => {
    expect(hasLeft(ride('2026-12-30', '09:59'), now)).toBe(true);
    expect(hasLeft(ride('2026-12-30', '10:01'), now)).toBe(false);
  });

  it('shortens ages', () => {
    expect(timeAgo(new Date(now.getTime() - 20_000).toISOString(), now)).toBe('now');
    expect(timeAgo(new Date(now.getTime() - 5 * 60_000).toISOString(), now)).toBe('5 min');
    expect(timeAgo(new Date(now.getTime() - 3 * 3_600_000).toISOString(), now)).toBe('3 h');
  });
});

describe('words for people and money', () => {
  it('says free instead of zero', () => {
    expect(money(null)).toBe('Free');
    expect(money(0)).toBe('Free');
    expect(money(1250)).toBe('₹1,250');
  });

  it('writes ordinals and study lines', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
    ]);
    expect(studyLine({ course: 'Civil', year: 3 })).toBe('Civil, 3rd year');
    expect(studyLine({ course: null, year: null })).toBe('');
  });

  it('joins names', () => {
    expect(listNames(['Asha'])).toBe('Asha');
    expect(listNames(['Asha', 'Ravi'])).toBe('Asha and Ravi');
    expect(listNames(['Asha', 'Ravi', 'Meera'])).toBe('Asha, Ravi and Meera');
  });
});
