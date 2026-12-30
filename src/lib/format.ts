/** Dates, times and money in the words the app uses. */

import type { StudentProfile } from '@/types/domain';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86_400_000;

const pad = (value: number) => String(value).padStart(2, '0');

/** Local calendar date as `YYYY-MM-DD`. */
export function dateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateOnlyFromOffset(days: number, from: Date = new Date()): string {
  return dateOnly(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));
}

/** `YYYY-MM-DD` as local midnight, never UTC. */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function departsAt(date: string, time: string): Date {
  const [hour, minute] = time.split(':').map(Number);
  const when = parseDateOnly(date);
  when.setHours(hour ?? 0, minute ?? 0, 0, 0);
  return when;
}

export function hasLeft(ride: { departureDate: string; departureTime: string }, now = new Date()) {
  return departsAt(ride.departureDate, ride.departureTime).getTime() <= now.getTime();
}

function daysFromToday(value: string, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((parseDateOnly(value).getTime() - today.getTime()) / DAY_MS);
}

/** "Today", "Tomorrow", "Friday", then "14 Jan". */
export function dayLabel(value: string, now = new Date()): string {
  const days = daysFromToday(value, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  const date = parseDateOnly(value);
  if (days > 1 && days < 7) return DAYS[date.getDay()] ?? '';
  return `${date.getDate()} ${MONTHS[date.getMonth()] ?? ''}`;
}

/** "Tomorrow, Thu 31 Dec" or "Friday, 1 Jan": the relative word and the date, without repeating. */
export function fullDay(value: string, now = new Date()): string {
  const label = dayLabel(value, now);
  const [, date, month] = shortDate(value).split(' ');
  return DAYS.includes(label)
    ? `${label}, ${date} ${month}`
    : /\d/.test(label)
      ? shortDate(value)
      : `${label}, ${shortDate(value)}`;
}

/** "Fri 2 Jan" */
export function shortDate(value: string): string {
  const date = parseDateOnly(value);
  return `${DAYS[date.getDay()]?.slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "18:30" as { clock: "6:30", period: "PM" }. */
export function clockParts(value: string): { clock: string; period: 'AM' | 'PM' } {
  const [hour = 0, minute = 0] = value.split(':').map(Number);
  return {
    clock: `${hour % 12 === 0 ? 12 : hour % 12}:${pad(minute)}`,
    period: hour >= 12 ? 'PM' : 'AM',
  };
}

export function clock(value: string): string {
  const parts = clockParts(value);
  return `${parts.clock} ${parts.period}`;
}

/** "in 40 min" or "in 3 h" for a ride leaving within the next twelve hours. */
export function leavesIn(
  ride: { departureDate: string; departureTime: string },
  now = new Date(),
): string | null {
  const minutes = Math.round(
    (departsAt(ride.departureDate, ride.departureTime).getTime() - now.getTime()) / 60_000,
  );
  if (minutes <= 0 || minutes > 12 * 60) return null;
  if (minutes < 60) return `in ${minutes} min`;
  return `in ${Math.floor(minutes / 60)} h${minutes % 60 >= 10 && minutes < 240 ? ` ${minutes % 60} min` : ''}`;
}

export function timeAgo(iso: string, now = new Date()): string {
  const minutes = Math.floor(Math.max(0, now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  return dayLabel(dateOnly(new Date(iso)), now);
}

/** Clock time of a message, on this phone's clock. */
export function clockOf(iso: string): string {
  const date = new Date(iso);
  return clock(`${pad(date.getHours())}:${pad(date.getMinutes())}`);
}

export function money(value: number | null | undefined): string {
  return value ? `₹${value.toLocaleString('en-IN')}` : 'Free';
}

export function count(value: number, noun: string, plural = `${noun}s`): string {
  return `${value} ${value === 1 ? noun : plural}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function ordinal(value: number): string {
  const tens = value % 100;
  if (tens >= 11 && tens <= 13) return `${value}th`;
  return `${value}${['th', 'st', 'nd', 'rd'][value % 10] ?? 'th'}`;
}

/** "Computer Science, 3rd year", with whatever the student chose to show. */
export function studyLine(person: Pick<StudentProfile, 'course' | 'year'>): string {
  return [person.course, person.year ? `${ordinal(person.year)} year` : null]
    .filter(Boolean)
    .join(', ');
}

/** "Asha", "Asha and Ravi", "Asha, Ravi and Meera". */
export function listNames(names: string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
