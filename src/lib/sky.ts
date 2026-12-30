/**
 * Time of day is the first thing a rider needs, so the app draws it as a sky.
 * Hours are local, 0 to 24.
 */

export interface Sky {
  name: 'dawn' | 'day' | 'dusk' | 'night';
  color: string;
  /** Buildings on the horizon. */
  far: string;
  /** Text that stays readable on `color`. */
  text: 'ink' | 'white';
}

const DAWN: Sky = { name: 'dawn', color: '#FFC59B', far: '#EE9A76', text: 'ink' };
const DAY: Sky = { name: 'day', color: '#9AD6F6', far: '#74BFE8', text: 'ink' };
const DUSK: Sky = { name: 'dusk', color: '#FF9468', far: '#D9635A', text: 'ink' };
const NIGHT: Sky = { name: 'night', color: '#1A2350', far: '#33417F', text: 'white' };

export const SKIES = { dawn: DAWN, day: DAY, dusk: DUSK, night: NIGHT };

/** "18:30" to 18.5. */
export function hourOf(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return (hour ?? 0) + (minute ?? 0) / 60;
}

export function hourNow(now: Date = new Date()): number {
  return now.getHours() + now.getMinutes() / 60;
}

export function skyAt(hour: number): Sky {
  'worklet';
  if (hour < 5 || hour >= 19) return NIGHT;
  if (hour < 8) return DAWN;
  if (hour < 17) return DAY;
  return DUSK;
}

/** Stops for blending the sky while the hour changes under a finger. */
export const SKY_STOPS = {
  hours: [0, 4.5, 6, 8.5, 16.5, 17.75, 19.5, 24],
  color: [NIGHT, NIGHT, DAWN, DAY, DAY, DUSK, NIGHT, NIGHT].map((sky) => sky.color),
  far: [NIGHT, NIGHT, DAWN, DAY, DAY, DUSK, NIGHT, NIGHT].map((sky) => sky.far),
};

/** 0 on the horizon, 1 overhead. Below 0 the sun has set. */
export function sunHeight(hour: number): number {
  'worklet';
  return Math.sin((Math.PI * (hour - 5.5)) / 13.25);
}
