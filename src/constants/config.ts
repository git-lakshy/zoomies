/** Names and addresses that are safe to ship in the app. Keys belong in `.env.local`. */

export const APP = {
  name: 'Zoomies',
  /** Colleges live in the database. This is the wording for the first one. */
  college: {
    name: 'Dayananda Sagar College of Engineering',
    short: 'DSCE',
    domain: 'dsce.edu.in',
  },
} as const;

export const SUPPORT_EMAIL = 'support@zoomies.app';
