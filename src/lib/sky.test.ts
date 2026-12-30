import { hourOf, skyAt, sunHeight } from '@/lib/sky';

describe('sky', () => {
  it('reads the hour out of a clock time', () => {
    expect(hourOf('18:30')).toBe(18.5);
    expect(hourOf('00:00')).toBe(0);
  });

  it.each([
    ['04:45', 'night'],
    ['05:00', 'dawn'],
    ['12:00', 'day'],
    ['16:50', 'day'],
    ['17:45', 'dusk'],
    ['19:00', 'night'],
    ['23:59', 'night'],
  ])('%s is %s', (time, name) => {
    expect(skyAt(hourOf(time)).name).toBe(name);
  });

  it('keeps the sun down at night', () => {
    expect(sunHeight(12)).toBeGreaterThan(0.9);
    expect(sunHeight(2)).toBeLessThan(0);
    expect(sunHeight(21)).toBeLessThan(0);
  });
});
