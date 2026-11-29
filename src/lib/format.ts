/**
 * Small, dependency-free formatting helpers for dates, times and money.
 * Mock data uses relative dates, so these helpers must stay timezone-safe.
 */

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Parse `YYYY-MM-DD` as a local calendar date (never UTC). */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar date offset from today, `YYYY-MM-DD`. */
export function dateOnlyFromOffset(offsetDays: number, base: Date = new Date()): string {
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "Mon, 24 Nov" from a `YYYY-MM-DD` value. */
export function formatFullDate(value: string): string {
  const date = parseDateOnly(value);
  return `${DAYS_SHORT[date.getDay()] ?? ''}, ${date.getDate()} ${
    MONTHS_SHORT[date.getMonth()] ?? ''
  }`.trim();
}

/** "Today", "Tomorrow", "Mon", or "24 Nov". */
export function formatJourneyDate(value: string): string {
  const date = parseDateOnly(value);
  const today = startOfToday();
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return DAYS_SHORT[date.getDay()] ?? '';
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()] ?? ''}`.trim();
}

export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function departureHasPassed(date: string, time: string, now: Date = new Date()): boolean {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const when = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
  return when.getTime() <= now.getTime();
}

/** "18:30" → "6:30 PM". */
export function formatClock(value: string): string {
  const [hourRaw, minuteRaw] = value.split(':').map(Number);
  const hour = hourRaw ?? 0;
  const minute = minuteRaw ?? 0;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${pad(minute)} ${suffix}`;
}

/** "Sat, 22 Nov" for the Home header. */
export function formatLongDate(date: Date = new Date()): string {
  return `${DAYS_SHORT[date.getDay()] ?? ''}, ${date.getDate()} ${
    MONTHS_SHORT[date.getMonth()] ?? ''
  }`.trim();
}

/** Compact relative time for activity and notifications. */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const diffMs = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;

  return formatJourneyDate(iso.slice(0, 10));
}

/** `₹250`, or "Free" when there is no contribution. */
export function formatMoney(value?: number | null): string {
  return value == null ? 'Free' : `₹${value}`;
}

/** OPEN → "Open", and the other listing statuses in the same words. */
export function statusWord(status: string): string {
  if (status === 'OPEN') return 'Open';
  if (status === 'FULL') return 'Full';
  if (status === 'CLOSED') return 'Closed';
  if (status === 'CANCELLED') return 'Cancelled';
  if (status === 'COMPLETED') return 'Completed';
  return status;
}

/** First name for greetings. */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}
