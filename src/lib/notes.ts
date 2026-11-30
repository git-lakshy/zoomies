import type { NoteRow } from '@/lib/rides';

export function groupNotes(notes: NoteRow[]): { note: NoteRow; count: number }[] {
  const groups: { note: NoteRow; count: number }[] = [];
  for (const note of notes) {
    const last = groups[groups.length - 1];
    if (last && last.note.title === note.title) last.count += 1;
    else groups.push({ note, count: 1 });
  }
  return groups;
}
