import type { Reaction } from '@/types/domain';

/** Picked for sorting out a ride: yes, done, on the way, thanks, and two for fun. */
export const EMOJI = ['👍', '✅', '🚕', '🙏', '😂', '❤️'] as const;

export interface ReactionCount {
  emoji: string;
  count: number;
  mine: boolean;
}

/** One entry per emoji on a message, in the order they first appeared. */
export function countReactions(all: Reaction[], messageId: string, me: string): ReactionCount[] {
  const counts = new Map<string, ReactionCount>();
  for (const { messageId: on, emoji, userId } of all) {
    if (on !== messageId) continue;
    const entry = counts.get(emoji) ?? { emoji, count: 0, mine: false };
    counts.set(emoji, { emoji, count: entry.count + 1, mine: entry.mine || userId === me });
  }
  return [...counts.values()];
}

export function toggleReaction(
  all: Reaction[],
  reaction: Reaction,
): { next: Reaction[]; on: boolean } {
  const same = (one: Reaction) =>
    one.messageId === reaction.messageId &&
    one.userId === reaction.userId &&
    one.emoji === reaction.emoji;
  const on = !all.some(same);
  return { next: on ? [...all, reaction] : all.filter((one) => !same(one)), on };
}
