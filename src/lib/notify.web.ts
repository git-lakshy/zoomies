import type { Trip } from '@/lib/pages';

import type { Alert, AlertAccess } from './notify';

/** Browsers get the in-app banner only. The names match notify.ts. */

export const alertsSupported = false;
export function setUpAlerts(): void {}
export function setOnScreen(_url: string | null): void {}
export async function clearAlerts(): Promise<void> {}
export async function alertAccess(): Promise<AlertAccess> {
  return 'blocked';
}
export async function askForAlerts(): Promise<AlertAccess> {
  return 'blocked';
}
export async function showAlert(_alert: Alert): Promise<boolean> {
  return false;
}
export async function remindersOn(): Promise<boolean> {
  return false;
}
export async function setReminders(_on: boolean): Promise<void> {}
export async function scheduleReminders(_trips: Trip[]): Promise<void> {}
export async function pushToken(): Promise<string | null> {
  return null;
}
export function useAlertTaps(_open: (url: string) => void): void {}
