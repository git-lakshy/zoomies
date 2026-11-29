import { resolvePlace, suggestPlaces } from '@/constants/places';

describe('campus places', () => {
  const same = (query: string, id: string) => {
    expect(resolvePlace(query)).toBe(id);
  };

  it('treats campus nicknames as DSCE', () => {
    for (const query of ['dsce', 'dayananda sagar', 'DS college', 'college', 'campus']) {
      same(query, 'dsce');
    }
    expect(resolvePlace('dsce')).toBe(resolvePlace('DSCE Main Gate'));
  });

  it('treats airport nicknames as Kempegowda', () => {
    for (const query of ['kempegowda', 'KIA', 'BLR', 'airport', 'bengaluru airport']) {
      same(query, 'airport');
    }
    expect(resolvePlace('airprot')).toBe('airport');
    expect(resolvePlace('airprot')).toBe(resolvePlace('Kempegowda Airport T1'));
  });

  it('resolves the other campus stops, including typos', () => {
    same('majestic', 'majestic');
    same('ksr', 'majestic');
    same('bengaluru city station', 'majestic');
    same('yeshwantpur', 'yeshwantpur');
    same('kr puram', 'kr-puram');
    same('kumaraswamy layout metro', 'kumaraswamy');
    same('banashankari', 'banashankari');
    same('hostel', 'hostel');
    same('dayanand sagr', 'dsce');
    expect(resolvePlace('college circle')).toBeNull();
  });

  it('suggests the canonical place for a typo', () => {
    expect(suggestPlaces('airprot').map((place) => place.id)).toContain('airport');
    expect(suggestPlaces('dayanand sagr').map((place) => place.id)).toContain('dsce');
  });
});
