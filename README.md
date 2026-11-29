# zoomies

**Your journey, your people.**

College-first carpooling and student travel coordination. Students post an **OFFER** (transport is available) or a **LOOKING** listing (intent without confirmed transport), then discover and coordinate with students travelling the same way.

Zoomies coordinates journeys. It is not a taxi operator and does not process payments.

---

## Stack

| Layer         | Technology                                            |
| ------------- | ----------------------------------------------------- |
| Mobile        | React Native 0.88 · Expo SDK 58 · TypeScript (strict) |
| Navigation    | Expo Router (typed routes)                            |
| Backend       | Supabase (Postgres, Auth, RLS, Realtime)              |
| Email         | Resend SMTP via Supabase Auth (confirmation links)    |
| Notifications | In-app first; Expo push in a dev build (Phase 5)      |
| Maps          | Google Maps Platform — P1                             |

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

Warm paper and a stamp red, defined in `src/constants/theme.ts`. The direction is in `docs/design.md`.

| Token      | Value     |
| ---------- | --------- |
| background | `#F3EEE6` |
| surface    | `#FFFCF8` |
| border     | `#E0D5C6` |
| accent     | `#D23B2A` |
| text       | `#1C1612` |
| offer      | `#1F7A4D` |
| looking    | `#24557A` |

Type: Newsreader for titles, IBM Plex Sans for UI, IBM Plex Mono for times and fares.

## Phase status

- [x] **Phase 0** — product, architecture and screen plan approved
- [x] **Phase 1** — foundation, theme, UI kit, welcome screen, Android verification
- [x] **Phase 2** — screens. Signed-out preview uses `src/data/mock.ts`. Signed-in screens read the database.
- [x] **Phase 3** — Supabase schema, RLS, auth
- [x] **Phase 4** — search, requests, seat allocation
- [x] **Phase 5** — messaging and in-app notifications. Expo push is not in this build.
- [x] **Phase 6** — report, block, RLS and seat-race tests
- [ ] Phase 7 — release preparation
- [ ] Phase 8 — iOS readiness

## Auth notes

- Sign-up is limited to `@dsce.edu.in` addresses (client + database trigger).
- Email confirmation is required and handled by Resend. In Expo Go the link opens a
  web page; return to the app and log in manually. Deep linking arrives with a dev
  build.
- Only a profile with `verification_status = 'VERIFIED'` can reach the dashboard;
  unverified sessions are held on the pending screen.

## Local development

Requires Docker and the Supabase CLI.

```bash
supabase start
npm run seed:dev
npm run test:db
```

`supabase start` prints a local anon key. Put it in `.env.local` with the local API URL (`http://127.0.0.1:54321`). Do not point this app at the hosted project from a development checkout, and do not run `supabase db push` against it. `db reset` loads `seed.sql` only.

`npm run seed:dev` loads invented students, listings, requests, chats and notifications into the local database. It refuses any URL that is not localhost. Every local account uses the password `campus-ride` on `@students.zoomies.test`. Examples:

- `aanya.rao.dev@students.zoomies.test`
- `kabir.menon.dev@students.zoomies.test`

A development build can show a Dev login button when both `__DEV__` is true and `EXPO_PUBLIC_DEV_LOGIN=1`. Set `EXPO_PUBLIC_DEV_LOGIN_EMAIL` and `EXPO_PUBLIC_DEV_LOGIN_PASSWORD` in `.env.local`. Do not set `EXPO_PUBLIC_DEV_LOGIN`, `EXPO_PUBLIC_DEV_LOGIN_EMAIL`, or `EXPO_PUBLIC_DEV_LOGIN_PASSWORD` on an EAS production profile. That button is absent from production builds. The fixture domain is accepted by the client only while `__DEV__` is true.

## Notes

- Secrets go in `.env.local` (gitignored); see `.env.example`.
- Launch college: Dayananda Sagar College of Engineering (`@dsce.edu.in`). College rules live in the database so more colleges can be added without code changes.
