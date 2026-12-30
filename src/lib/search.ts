import { foldPlace, resolvePlace } from '@/constants/places';
import { dateOnlyFromOffset } from '@/lib/format';
import type { TransportType } from '@/types/domain';

export type TimeWindow = 'ANY' | 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
export type TransportFilter = 'ANY' | TransportType;

export interface RideSearch {
  origin: string;
  destination: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** Days either side of the date to include. */
  flexDays: number;
  timeWindow: TimeWindow;
  travellers: number;
  transport: TransportFilter;
  maxBudget: number | null;
}

export const HOME_BASE = 'DSCE campus';

export const TIME_WINDOWS: { value: TimeWindow; label: string }[] = [
  { value: 'ANY', label: 'Any time' },
  { value: 'MORNING', label: 'Morning' },
  { value: 'AFTERNOON', label: 'Afternoon' },
  { value: 'EVENING', label: 'Evening' },
  { value: 'NIGHT', label: 'Night' },
];

type Params = Record<string, string | string[] | undefined>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads a route out of the address. Everything else on the results screen starts at "any". */
export function readRoute(params: Params): { origin: string; destination: string; date: string } {
  const date = one(params.date) ?? '';
  return {
    origin: one(params.origin)?.trim() || HOME_BASE,
    destination: one(params.destination)?.trim() ?? '',
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : dateOnlyFromOffset(0),
  };
}

/** Whether a clock time falls inside a part of the day. Same hours as the database. */
export function inTimeWindow(time: string, window: TimeWindow): boolean {
  const hour = Number(time.slice(0, 2));
  if (window === 'MORNING') return hour >= 5 && hour < 12;
  if (window === 'AFTERNOON') return hour >= 12 && hour < 17;
  if (window === 'EVENING') return hour >= 17 && hour < 22;
  if (window === 'NIGHT') return hour >= 22 || hour < 5;
  return true;
}

/** Same stop, allowing for nicknames: "airport", "KIA" and "Kempegowda Airport T1" all match. */
export function samePlace(left: string, right: string): boolean {
  const a = resolvePlace(left);
  if (a && a === resolvePlace(right)) return true;
  const x = foldPlace(left);
  const y = foldPlace(right);
  return x.length > 0 && y.length > 0 && (x.includes(y) || y.includes(x));
}
