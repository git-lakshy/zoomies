import { countReactions, toggleReaction } from '@/components/chat/reactions';

const by = (userId: string, emoji: string, messageId = 'm1') => ({ messageId, userId, emoji });

describe('reactions', () => {
  it('counts per emoji and marks yours', () => {
    const all = [by('me', '👍'), by('asha', '👍'), by('asha', '🚕'), by('ravi', '👍', 'm2')];
    expect(countReactions(all, 'm1', 'me')).toEqual([
      { emoji: '👍', count: 2, mine: true },
      { emoji: '🚕', count: 1, mine: false },
    ]);
  });

  it('adds once and takes back on the second tap', () => {
    const first = toggleReaction([], by('me', '👍'));
    expect(first.on).toBe(true);
    const second = toggleReaction(first.next, by('me', '👍'));
    expect(second).toEqual({ next: [], on: false });
  });

  it('leaves other people alone', () => {
    const { next } = toggleReaction([by('asha', '👍'), by('me', '👍')], by('me', '👍'));
    expect(next).toEqual([by('asha', '👍')]);
  });
});
