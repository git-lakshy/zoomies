import type { IconName } from '@/components/ui/icon';
import { colors } from '@/constants/theme';
import type { Note } from '@/types/domain';

const looks: Record<string, { icon: IconName; fill: string; ink: string }> = {
  REQUEST_RECEIVED: { icon: 'hand-left', fill: colors.taxiSoft, ink: colors.taxiInk },
  REQUEST_APPROVED: { icon: 'checkmark-circle', fill: colors.goSoft, ink: colors.go },
  REQUEST_REJECTED: { icon: 'close-circle', fill: colors.stopSoft, ink: colors.stop },
  NEW_MESSAGE: { icon: 'chatbubble', fill: colors.signSoft, ink: colors.sign },
  MATCH_SUGGESTION: { icon: 'people', fill: colors.signSoft, ink: colors.sign },
};

export function noteLook(type: string) {
  return looks[type] ?? { icon: 'car-sport' as IconName, fill: colors.well, ink: colors.inkSoft };
}

/** The database writes short titles. These say what happened. */
export function noteTitle(note: Pick<Note, 'type' | 'title'>): string {
  if (note.type === 'REQUEST_RECEIVED') return 'Someone wants a seat';
  if (note.type === 'REQUEST_APPROVED') return 'You got the seat';
  if (note.type === 'REQUEST_REJECTED') return 'No seat this time';
  if (note.type === 'MATCH_SUGGESTION') return 'Someone wants to share a cab';
  return note.title;
}
