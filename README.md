# zoomies

**Your journey, your people.**

College-first carpooling and student travel coordination. Students post an **OFFER** (transport is available) or a **LOOKING** listing (intent without confirmed transport), then discover and coordinate with students travelling the same way.

Zoomies coordinates journeys. It is not a taxi operator and does not process payments.

---

## Stack

| Layer | Technology |
|---|---|
| Mobile | React Native 0.88 · Expo SDK 58 · TypeScript (strict) |
| Navigation | Expo Router (typed routes) |
| Backend | Supabase (Postgres, Auth, RLS, Realtime, Storage) — live for auth |
| Email | Resend SMTP via Supabase Auth (confirmation links) |
| Notifications | In-app first; Expo push in a dev build (Phase 5) |
| Maps | Google Maps Platform — P1 |

## Commands

```bash
npm install          # install dependencies
npm start            # start the Expo dev server
npm run android      # start and open on the Android emulator
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run format       # prettier --write
```

Primary test target: Android Studio AVD **Medium_Phone_API_37.0**, via Expo Go.
iOS builds require macOS/Xcode or a cloud build — the shared code stays platform-neutral.

## Structure

```
src/
  app/                 Expo Router routes only
    index.tsx          session + verification gate
    (auth)/            welcome, sign-up, login, pending-verification
    (tabs)/            home, explore, my-rides, inbox, profile
    (dev)/ui-kit.tsx   design-system preview (dev only)
  components/
    ui/                reusable primitives (button, input, badge, card…)
    auth/              auth provider, forms, resend, pending screen
    layout/            screen shell (safe area, scroll, keyboard)
    home/ find-ride/ listing/   feature groups
    dev/               development-only helpers
  constants/           theme tokens, listing metadata, app config
  data/                development-only mock data
  lib/                 auth, search, formatting, Supabase client
  types/               domain + UI types
```

Path alias: `@/*` → `src/*`.

## Design tokens

Navy + orange, defined once in `src/constants/theme.ts`:

| Token | Value |
|---|---|
| background | `#101827` |
| surface | `#172235` |
| border | `#2A374B` |
| accent | `#F5A623` |
| text | `#FFFFFF` |
| textSecondary | `#AAB4C3` |

Type: Plus Jakarta Sans (400–800). Spacing: 4pt scale. Radii: 6–999.

## Phase status

- [x] **Phase 0** — product, architecture and screen plan approved
- [x] **Phase 1** — foundation, theme, UI kit, welcome screen, Android verification
- [ ] Phase 2 — all screens with mock data (Batches A and B done; C–F remain)
- [x] **Phase 3** — Supabase schema, RLS, auth and persistence (auth verified end-to-end; RPCs land in Phase 4)
- [ ] Phase 4 — matching, requests, atomic seat allocation
- [ ] Phase 5 — messaging, notifications, push dev build
- [ ] Phase 6 — safety, security and concurrency testing
- [ ] Phase 7 — release preparation
- [ ] Phase 8 — iOS readiness

## Auth notes

- Sign-up is limited to `@dsce.edu.in` addresses (client + database trigger).
- Email confirmation is required and handled by Resend. In Expo Go the link opens a
  web page; return to the app and log in manually. Deep linking arrives with a dev
  build.
- Only a profile with `verification_status = 'VERIFIED'` can reach the dashboard;
  unverified sessions are held on the pending screen.

## Notes

- No git repository is initialised in this project (by request).
- Secrets go in `.env.local` (gitignored); see `.env.example`.
- Launch college: Dayananda Sagar College of Engineering (`@dsce.edu.in`). College rules live in the database from Phase 3 so more colleges can be added without code changes.
