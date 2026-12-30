export interface OfferDraft {
  transport: 'PERSONAL_VEHICLE' | 'SHARED_CAB';
  origin: string;
  destination: string;
  date: string;
  time: string;
  flexibility: number;
  seats: number;
  contribution: string;
  pickup: string;
  notes: string;
}

export interface LookingDraft {
  transport: 'PERSONAL_VEHICLE' | 'SHARED_CAB' | 'EITHER';
  origin: string;
  destination: string;
  date: string;
  time: string;
  flexibility: number;
  travellers: number;
  budget: string;
  pickup: string;
  notes: string;
}

export type FieldErrors = Record<string, string | undefined>;

export function validatePlace(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length < 2) return 'Pick a place first';
  if (trimmed.length > 160) return 'That place name is too long';
  return undefined;
}

export function validateRoute(origin: string, destination: string): FieldErrors {
  const errors: FieldErrors = {};
  const originError = validatePlace(origin);
  const destinationError = validatePlace(destination);
  if (originError) errors.origin = originError;
  if (destinationError) errors.destination = destinationError;
  if (
    !originError &&
    !destinationError &&
    origin.trim().toLowerCase() === destination.trim().toLowerCase()
  ) {
    errors.destination = 'Those are the same place';
  }
  return errors;
}

export function validateClock(value: string): string | undefined {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())) {
    return 'Pick a time';
  }
  return undefined;
}

export function validateDeparture(
  date: string,
  time: string,
  now: Date = new Date(),
): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Pick a date';
  const timeError = validateClock(time);
  if (timeError) return timeError;

  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const when = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0, 0, 0);
  if (when.getTime() < now.getTime() - 15 * 60_000)
    return 'That time has already gone. Pick a later one.';

  const latest = new Date(now);
  latest.setDate(latest.getDate() + 120);
  if (when > latest) return 'Pick a day in the next four months';
  return undefined;
}

export function validateCount(value: number, noun: string): string | undefined {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    return `${noun} can be 1 to 6`;
  }
  return undefined;
}

export function validateMoney(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return 'Use a whole amount, like 250';
  const amount = Number(trimmed);
  if (amount < 0 || amount > 20_000) return 'That’s more than anyone should pay for a seat';
  return undefined;
}

export function parseMoney(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return Number(trimmed);
}

export function validateNote(value: string, max = 1000): string | undefined {
  if (value.trim().length > max) return `Keep it under ${max} characters`;
  return undefined;
}

export function validateOffer(draft: OfferDraft, now: Date = new Date()): FieldErrors {
  return {
    ...validateRoute(draft.origin, draft.destination),
    when: validateDeparture(draft.date, draft.time, now),
    seats: validateCount(draft.seats, 'Seats'),
    contribution: validateMoney(draft.contribution),
    pickup: draft.pickup.trim().length > 500 ? 'Keep the pickup spot shorter' : undefined,
    notes: validateNote(draft.notes),
  };
}

export function validateLooking(draft: LookingDraft, now: Date = new Date()): FieldErrors {
  return {
    ...validateRoute(draft.origin, draft.destination),
    when: validateDeparture(draft.date, draft.time, now),
    travellers: validateCount(draft.travellers, 'Travellers'),
    budget: validateMoney(draft.budget),
    pickup: draft.pickup.trim().length > 500 ? 'Keep the pickup spot shorter' : undefined,
    notes: validateNote(draft.notes),
  };
}

export function firstError(errors: FieldErrors): string | undefined {
  return Object.values(errors).find((value) => value != null);
}

export function validateJoin(seats: number, available: number, message: string): FieldErrors {
  const count = validateCount(seats, 'Seats');
  return {
    seats: count ?? (seats > available ? `Only ${available} left now` : undefined),
    message: validateNote(message, 500),
  };
}

export function validateProfileEdit(input: {
  fullName: string;
  course: string;
  year: string;
  bio: string;
}): FieldErrors {
  const name = input.fullName.trim();
  const year = input.year.trim();
  const yearNumber = Number(year);
  return {
    fullName:
      name.length < 2
        ? 'Tell us your name'
        : name.length > 120
          ? 'That name is too long'
          : undefined,
    course: input.course.trim().length > 120 ? 'Shorten the course name' : undefined,
    year:
      year.length === 0
        ? undefined
        : !Number.isInteger(yearNumber) || yearNumber < 1 || yearNumber > 8
          ? 'Pick a year from 1 to 8'
          : undefined,
    bio: input.bio.trim().length > 500 ? 'Keep it under 500 characters' : undefined,
  };
}

export function validateReport(reason: string, description: string): FieldErrors {
  const reasons = ['HARASSMENT', 'SPAM', 'SAFETY', 'FAKE_PROFILE', 'OTHER'];
  return {
    reason: reasons.includes(reason) ? undefined : 'Pick what happened',
    description: validateNote(description, 1000),
  };
}

export function validatePassword(password: string, confirm: string): FieldErrors {
  return {
    password: password.length < 8 ? 'Use at least 8 characters' : undefined,
    confirm: password !== confirm ? 'The two passwords are different' : undefined,
  };
}
