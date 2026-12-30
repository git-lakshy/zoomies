import * as live from './live';
import { preview } from './preview';

export type Backend = typeof live;

let signedIn = false;

/** Called when a session starts or ends, before any screen loads. */
export function setSignedIn(on: boolean): void {
  signedIn = on;
}

/** Signed in: Supabase. Signed out: a made-up campus kept in memory. Same functions either way. */
export function api(): Backend {
  return signedIn ? live : preview;
}
