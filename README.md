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

Blue and white, with yellow for the strongest action. Tokens live in `src/constants/theme.ts`. The direction is in `docs/design.md`.

![Zoomies](docs/showcase.png)

| Token      | Value     |
| ---------- | --------- |
| background | `#F5F7FB` |
| surface    | `#FFFFFF` |
| border     | `#E3E7EF` |
| accent     | `#2251E8` |
| yellow     | `#FFC629` |
| text       | `#13161F` |
| danger     | `#C42B2B` |

Type: Plus Jakarta Sans, SIL Open Font License 1.1. Times and prices use the same face with tabular figures.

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

## Supabase

Create an empty project, then from this repo:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

`db push` applies `supabase/migrations/0001_initial.sql`. That file builds the schema and inserts the DSCE college (`dsce.edu.in`) and the places list.

In the project Authentication settings:

- Turn email confirmation on.
- Set the site URL.
- Add the redirect URL `zoomies://**`.
- Configure SMTP so confirmation mail can send.

Copy the project URL and the anon key into `.env.local`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

## Local development

Requires Docker and the Supabase CLI.

```bash
supabase start
npm run seed:dev
npm run test:db
```

`supabase start` prints a local anon key. Put it in `.env.local` with the local API URL (`http://127.0.0.1:54321`). `db reset` runs the migration and `seed.sql`.

`npm run seed:dev` loads invented students, listings, requests, chats and notifications into the local database. It refuses any URL that is not localhost. Every local account uses the password `campus-ride` on `@students.zoomies.test`. Examples:

- `aanya.rao.dev@students.zoomies.test`
- `kabir.menon.dev@students.zoomies.test`

A development build can show a Dev login button when both `__DEV__` is true and `EXPO_PUBLIC_DEV_LOGIN=1`. Set `EXPO_PUBLIC_DEV_LOGIN_EMAIL` and `EXPO_PUBLIC_DEV_LOGIN_PASSWORD` in `.env.local`. The fixture domain is accepted by the client only while `__DEV__` is true.

`eas.json` has a `preview` profile: an Android APK with internal distribution. It uses the EAS `preview` environment, which must define `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Do not set `EXPO_PUBLIC_DEV_LOGIN` there.

## Notes

- Secrets go in `.env.local` (gitignored); see `.env.example`.
- Launch college: Dayananda Sagar College of Engineering (`@dsce.edu.in`). College rules live in the database so more colleges can be added without code changes.
