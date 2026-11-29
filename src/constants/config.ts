/**
 * Product-level constants that are safe to ship in the client bundle.
 * Anything secret (Supabase keys, Maps keys) belongs in `.env.local`, never here.
 */

export const APP = {
  name: 'zoomies',
  tagline: 'Your journey, your people.',
  description: 'Find your people. Share your ride. Make every journey better.',
  /** Launch community. Colleges live in the database; this is display copy only. */
  launchCollege: {
    name: 'Dayananda Sagar College of Engineering',
    shortName: 'DSCE',
    city: 'Bengaluru',
    emailDomain: 'dsce.edu.in',
  },
} as const;

export const SUPPORT_EMAIL = 'support@zoomies.app';
