import { hotScore } from '@/lib/hot';

describe('hot score', () => {
  const now = new Date('2026-11-29T12:00:00Z');

  it('ranks a fresh post above an older one with the same interest', () => {
    const fresh = hotScore(4, 1, new Date('2026-11-29T11:00:00Z'), now);
    const older = hotScore(4, 1, new Date('2026-11-28T12:00:00Z'), now);
    expect(fresh).toBeGreaterThan(older);
  });

  it('gives a new empty post a score', () => {
    expect(hotScore(0, 0, now, now)).toBeGreaterThan(0);
  });
});
