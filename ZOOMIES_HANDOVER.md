# ZOOMIES — Project Handover

**Last updated:** 29 November 2026
**Project path:** `C:\dev\zoomies`
**Status:** Phase 1 complete. Phase 2 **Batches A and B complete and emulator-verified**. **Phase 3 auth is complete and verified end-to-end** against the live Supabase project: sign-up, Resend confirmation email, verified-student gate, session persistence, pending screen and sign-out all work. Phase 2 batches C–F and Phase 4 (RPCs, real data) remain.
**Git:** No repository initialised (by request). No commits, remotes, or pushes.
**Backend:** Supabase project `wvcocqtfwdsljxclutjd.supabase.co` is live. Migration `0001_core_schema.sql` and `seed.sql` are applied; the DSCE row is present (confirmed via REST `GET /rest/v1/colleges` → 200). Custom SMTP is Resend (sending domain `auth.lilratstudios.in`, sender `noreply@auth.lilratstudios.in`); "Confirm email" is ON. A real account (`1ds24cs143@dsce.edu.in`) was confirmed and its profile flipped to `VERIFIED`. Site URL is being changed by the owner to `https://lilratstudios.in/`; `zoomies://**` stays in Redirect URLs for a future dev build.

> This document is the single source of truth for continuing the project in a new
> session. Read it fully before touching code. If reality disagrees with this
> document, **trust the code** and update this document.

---

## RESUME HERE

**Phase 3 auth is live and proven end-to-end with a real account.** The Supabase
project, schema, seed, RLS and auth triggers are applied. The app now has:

- a real login form and sign-up form (`@dsce.edu.in` enforced client-side and in
  the database trigger);
- a session-aware entry gate that only opens the dashboard for a loaded profile
  with `verification_status = 'VERIFIED'`;
- a pending-verification screen with **Check again**, **Resend confirmation email**
  and **Sign out**;
- a Profile-tab account card with **Sign out** behind a confirm dialog;
- a shared 60-second resend cooldown enforced in the service layer.

**Verified on 29 Nov 2026:** sign-up for `1ds24cs143@dsce.edu.in` → Resend email →
link clicked → `auth.users.email_confirmed_at` set (05:41 UTC) and
`profiles.verification_status = 'VERIFIED'` → app login → dashboard → cold-restart
session restore → Profile shows "Zoomies Test" + Verified student → sign-out →
Welcome.

**Known gap:** the pending-verification screen has not been exercised with a real
confirmed-but-`UNVERIFIED` session. Producing one needs a test user outside the
DSCE domain or a manual profile change, which requires owner approval. The gate is
code-enforced in both `index.tsx` and `(tabs)/_layout.tsx`.

**Still to do for Phase 3:** nothing blocking. Deep-link return from the
confirmation email (Step 7) remains deliberately deferred while the app runs in
Expo Go; the owner plans Site URL `https://lilratstudios.in/`.

**Phase 2 batches C–F are still unbuilt** (Offer wizard, Looking wizard, My Rides,
Inbox, Profile settings). The owner chose to start Phase 3 first; keep the
mock-driven screens and the Welcome → demo path working while backend work is
added.

> **Context rule:** before your context reaches **~60% used**, stop starting new
> work and follow the **Checkpoint protocol (§11)**. Do not wait until you are
> nearly out of tokens. A small, documented, verified increment is always better
> than an unfinished screen with a stale handover.

### Session log

| Date | Session | Work completed | Verified | Next |
|---|---|---|---|---|
| 29 Nov 2026 | Phase 3 auth (live backend) | Applied schema + seed to live Supabase project; Resend SMTP configured; real sign-up, login, resend with 60s cooldown, verified-student gate, pending-verification screen, Profile account card + sign-out | Emulator: Welcome, demo Home, Profile demo card, wrong-password error, sign-up domain rejection, real sign-up for `1ds24cs143@dsce.edu.in`, confirmation screen with 55s cooldown, login → dashboard, cold-restart session restore → dashboard, Profile real account + **Verified student**, sign-out → Welcome. REST confirmed `email_confirmed_at` + `verification_status=VERIFIED`. `tsc` + `lint` clean. **Pending-verification screen not exercised with a real unverified session.** | Phase 2 Batch C or Phase 4 RPCs; test the pending screen with an unverified session if the owner approves a test user |
| 24 Nov 2026 | Phase 3 foundation | Installed Supabase client + AsyncStorage + URL polyfill; guarded client module; draft core schema/RLS migration; seed + backend README | `tsc` + `lint` clean. **Migration unapplied; no project or keys.** | Owner supplies URL/anon key/region + schema sign-off |
| 24 Nov 2026 | Phase 2 Batch B | Mock search engine, Find a Ride form, search results with 3 groups + filters + states, OFFER/LOOKING listing detail, new UI primitives, 360dp truncation fix | Emulator: form validation/enablement, results groups/counts/reasons, all filters + sort, Ready/Loading/Empty/Offline, OFFER + LOOKING detail, both preview CTAs, 360dp results | Phase 3 (blocked on Supabase details); Phase 2 C–F remain |
| 23 Nov 2026 | Phase 2 Batch A | Domain types, mock data module, date helpers, 5-tab shell, Home screen, ListingCard + Home components, dev state switch, honest placeholder routes, Welcome demo entry | Emulator: tabs, active states, Inbox badge, Home actions, suggested matches, upcoming journeys, activity, loading/empty/offline states, retry, listing/notification/looking routes, Profile → Welcome, 360dp layout. `tsc` + `lint` clean | Phase 2 Batch B |
| 22 Nov 2026 | Phase 0–1 + handover | Planning, Expo foundation, design system, 19 UI primitives, Welcome screen, handover docs | Emulator: boot, navigation, scrolling, inputs, keyboard, dialog. `tsc` + `lint` clean | Phase 2, Batch A |

Add a row here at every checkpoint. Keep it short.

---

## 1. Project overview

### What Zoomies is

Zoomies is a **college-first student travel coordination platform**. Students post
journeys they are making (or want to make) and discover other students travelling
the same way, so they can share a car or cab, split costs, and avoid travelling
alone.

**Tagline:** _Your journey, your people._

Zoomies is **not** a taxi operator, transport provider, or payment processor. It
coordinates people. Money is settled directly between students; the MVP processes
no payments.

### Purpose

- Make student travel cheaper by filling empty seats and splitting cab fares.
- Make it safer and more social than posting into a generic group chat.
- Give students a trusted, college-verified pool of travellers.

### Target users

- College and university students.
- Journeys between campus, home, railway stations, airports, events, and nearby cities.
- Both short city trips and intercity trips.

### Launch college

- **Dayananda Sagar College of Engineering (DSCE)**, Bengaluru, Karnataka.
- Approved student email domain: **`@dsce.edu.in`**.
- This is display copy in `src/constants/config.ts` today. From Phase 3, college
  and domain rules live in the **database**, not in code, so more colleges can be
  added without an app release.

### Long-term vision

- Multi-college support, then inter-college discovery.
- Richer matching, saved places, ratings, group coordination.
- Possible in-app payments only if legally and operationally appropriate (P2, not MVP).
- One shared Android/iOS codebase.

### Core concept

A student can act as **both** a ride provider and a ride seeker. There are no
permanent "driver" and "passenger" account types.

Two listing types, one shared model:

| Type | Meaning |
|---|---|
| **OFFER** | Transportation **is available** — a car with spare seats, or an arranged shared cab. |
| **LOOKING** | The student **wants to travel** but transportation is **not confirmed**. |

This distinction must never blur in the UI, database, or matching engine.

---

## 2. Product requirements

### 2.1 Listing types

**OFFER** includes: creator, transport type (personal vehicle / shared cab),
origin, destination, date, departure time, flexibility window, seats available,
pickup info, optional expected contribution, notes, status.

**LOOKING** includes: creator, number of travellers, origin, destination,
preferred date/time, flexibility, transport preference (personal vehicle / shared
cab / either), optional budget, pickup preference, notes, status.

Database `CHECK` constraints (Phase 3) must make invalid combinations impossible:
an OFFER must have seats; a LOOKING listing must have a traveller count.

### 2.2 Matching

Three directions:

1. **OFFER → LOOKING** — a host finds students who need a ride.
2. **LOOKING → OFFER** — a seeker finds rides with seats.
3. **LOOKING ↔ LOOKING** — two students without transport discover each other and
   may coordinate a shared cab. This is a **suggestion, never a booking**.

Ranking factors (server-side, explainable, no ML in MVP):

- Destination compatibility (highest priority).
- Origin / pickup proximity (normalised coordinates where available).
- Travel date and departure time, including flexibility windows.
- Seat availability vs traveller count.
- Transport preference.
- Budget only when both sides provide one.

Every result should carry human-readable `match_reasons` (e.g. "Same destination ·
Leaves within 20 min · 2 seats left"). Never pad results with irrelevant matches.
Never auto-confirm a ride because a match exists.

### 2.3 MVP scope (P0)

1. Student email auth + college verification.
2. Student profiles.
3. OFFER and LOOKING listings.
4. Personal vehicle + shared cab.
5. Manual search.
6. Automatic match suggestions.
7. Listing detail screens.
8. Join requests with `PENDING → APPROVED / REJECTED / CANCELLED`.
9. Approve/reject by the host.
10. Atomic seat allocation (no overbooking under concurrency).
11. Listing lifecycle: `OPEN / FULL / CLOSED / CANCELLED / COMPLETED`.
12. Basic messaging / coordination.
13. In-app notifications.
14. Report and block.
15. Supabase RLS and backend authorization.

### 2.4 Later (do not build before MVP is stable)

- **P1:** map-based pickup selection, ratings/reviews, better match explanations,
  improved filters, saved locations, better group coordination.
- **P2:** live location, route optimisation, in-app payments, multi-college
  discovery, advanced matching, analytics.

### 2.5 Safety and authorization

- College email verification enforced by the **backend**, not by hiding UI.
- Report user, block user, basic moderation workflow.
- Privacy-conscious profiles; no unnecessary personal data.
- Only listing creators may approve/reject requests.
- Only conversation members may read/send messages.
- Notifications are private to their recipient.
- Blocks must be respected in discovery, matching, and messaging.
- Never expose the Supabase service-role key to the client.
- Never claim verification guarantees real-world safety.

### 2.6 Business rules to handle (define before implementing)

Cancellation by host; requester cancels; passenger leaves; listing becomes full or
closed; editing after requests arrive; blocked/reported users; two users racing for
the last seat; duplicate requests; invalid dates; missing location permission;
network loss; cross-college access; LOOKING groups that never find transport.

---

## 3. Technology stack

### 3.1 Actual versions (from `package.json` and `npm ls`)

| Package | Declared | Installed |
|---|---|---|
| expo | `~58.0.26` | 58.0.26 |
| react-native | `0.88.1` | 0.88.1 |
| react | `19.3.0` | 19.3.0 |
| expo-router | `~58.0.32` | 58.0.32 |
| typescript (dev) | `~6.0.3` | 6.0.3 |
| @expo/vector-icons | `^15.0.2` | 15.1.1 |
| @expo-google-fonts/plus-jakarta-sans | `^0.4.2` | 0.4.2 |
| eslint (dev) | `^9.39.5` | 9.39.5 |
| eslint-config-expo (dev) | `^58.0.4` | 58.0.4 |
| eslint-import-resolver-typescript (dev) | `^4.4.5` | 4.4.5 |
| prettier (dev) | `^3.10.1` | 3.10.1 |

Other runtime packages: `expo-constants`, `expo-device`, `expo-font`, `expo-image`,
`expo-linking`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`,
`expo-web-browser`, `react-native-gesture-handler`, `react-native-reanimated`,
`react-native-safe-area-context`, `react-native-screens`, `react-native-worklets`.

Why these exist:

- `expo-router` — file-based navigation with typed routes.
- `expo-font` + Plus Jakarta Sans — brand typography, loaded once in the root layout.
- `@expo/vector-icons` (Ionicons) — single icon family, cross-platform.
- `expo-image` — cached avatars/photos (used by `Avatar`).
- `expo-web-browser` — planned for Terms/Privacy links.
- `expo-device` — planned for push token registration in Phase 5.
- `expo-system-ui` — paints the native root background to avoid white flashes.

Removed from the template: `@expo/ui`, `expo-glass-effect`, `expo-symbols`,
`react-dom`, `react-native-web`, the demo components, `scripts/reset-project.js`,
and the template's `LICENSE`.

### 3.2 Project structure

```
C:\dev\zoomies
├─ app.json                  Expo config (dark UI, package ids, splash bg)
├─ package.json
├─ tsconfig.json             strict; "@/*" -> "./src/*"
├─ eslint.config.js          expo flat config + TS import resolver
├─ .prettierrc / .prettierignore
├─ .env.example              placeholders only (no real keys)
├─ .env.local                real URL + anon key (never committed)
├─ README.md
├─ supabase/                 APPLIED migrations + seed + backend notes
│  ├─ migrations/0001_core_schema.sql
│  └─ seed.sql
├─ assets/images/            template icons + splash (still Expo defaults)
└─ src/
   ├─ app/                   Expo Router routes ONLY
   │  ├─ _layout.tsx         fonts, splash gate, Stack, StatusBar
   │  ├─ index.tsx           session + profile verification gate
   │  ├─ (auth)/
   │  │  ├─ _layout.tsx
   │  │  ├─ welcome.tsx      implemented (+ dev demo preview link)
   │  │  ├─ sign-up.tsx      real Supabase sign-up
   │  │  ├─ login.tsx        real Supabase login
   │  │  └─ pending-verification.tsx  unverified-session holding screen
   │  ├─ (tabs)/
   │  │  ├─ _layout.tsx      5-tab shell + verified-session guard
   │  │  ├─ home.tsx         Home screen (implemented)
   │  │  ├─ explore.tsx      placeholder (future batch)
   │  │  ├─ my-rides.tsx     placeholder (Batch D)
   │  │  ├─ inbox.tsx        placeholder (Batch E)
   │  │  └─ profile.tsx      account card + sign-out (demo card when signed out)
   │  ├─ find-ride.tsx       Find a Ride search form (implemented)
   │  ├─ search-results.tsx  Search results (implemented)
   │  ├─ offer-ride.tsx      placeholder (Batch C)
   │  ├─ looking-for-ride.tsx placeholder (Batch C)
   │  ├─ listing/[id].tsx    listing detail, OFFER vs LOOKING (implemented)
   │  ├─ notifications.tsx   placeholder (Batch E)
   │  └─ (dev)/ui-kit.tsx    design-system preview (dev only)
   ├─ components/
   │  ├─ layout/screen.tsx   safe area + scroll + keyboard shell
   │  ├─ ui/                 19 reusable primitives + barrel index.ts
   │  ├─ auth/               auth-provider, sign-up-form, login-form,
   │  │                      resend-confirmation, pending-verification
   │  ├─ listing/listing-card.tsx   OFFER/LOOKING card
   │  ├─ find-ride/         search form, results, result group, transport option metadata
   │  ├─ listing/listing-detail-view.tsx  full listing detail composition
   │  ├─ home/               quick-action-card, upcoming-journey-card, activity-row
   │  └─ dev/                phase-placeholder, coming-soon, demo-state-switch
   ├─ constants/
   │  ├─ theme.ts            colors, fonts, spacing, radii, type, shadows
   │  ├─ config.ts           APP constants (name, tagline, DSCE, support email)
   │  └─ listing.ts          label/tone/icon metadata for enums
   ├─ data/
   │  └─ mock.ts             DEVELOPMENT-ONLY fictional data + helpers
   ├─ lib/
   │  ├─ format.ts           date/time/relative/money formatters
   │  ├─ auth.ts             sign-up/in/out, profile fetch, resend + cooldown, errors
   │  └─ supabase.ts         guarded client; null until env is configured
   └─ types/
      ├─ domain.ts           domain types incl. OfferListing / LookingListing
      └─ ui.ts               IconName, Tone
```

Rules already established:

- `src/app` contains **routes only**. No business logic or data fetching there.
- Reusable UI lives in `src/components/ui`. Feature-specific UI groups live in
  `src/components/<feature>/` (e.g. `listing/`, `home/`). Screens compose them.
- **Development-only** fixtures live in `src/data/mock.ts` and must never be treated
  as real data. Every file that ships mock data states this explicitly.
- Colors/spacing/type come from `src/constants/theme.ts`. Avoid new hex values.
- Path alias `@/*` → `src/*`. Use it instead of long relative paths.
- TypeScript is **strict**. `tsc --noEmit` must pass before a phase is called done.
- OFFER and LOOKING are discriminated unions in `src/types/domain.ts`, so code
  cannot read an OFFER-only field from a LOOKING listing (or vice versa).

### 3.3 npm scripts

| Command | Purpose |
|---|---|
| `npm start` | Start the Expo dev server (Metro). |
| `npm run android` | Start Metro and open on the running Android emulator. |
| `npm run ios` | Present but requires macOS/Xcode; not usable on Windows. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | `expo lint` (ESLint 9 flat config). |
| `npm run format` | Prettier write. |

---

## 4. Completed work

### 4.1 Foundation

- Fresh Expo SDK 58 project created at `C:\dev\zoomies` (template routes live in
  `src/app`, which is the SDK 58 convention and matches the intended structure).
- Template demo content removed; unused web/UI packages pruned.
- The scaffold had auto-created `.git` with one "Initial commit". It was **deleted**
  to honour the no-Git instruction. **No git repo exists now.**
- TypeScript strict, path aliases, ESLint flat config, Prettier.
- `.env.example` added; `.gitignore` covers `.env*` (except the example).
- `README.md` rewritten for the project.

### 4.2 Design system (`src/constants/theme.ts`)

**Colors**

| Token | Value | Use |
|---|---|---|
| `background` | `#101827` | App background |
| `surface` | `#172235` | Cards |
| `surfaceRaised` | `#1C2A40` | Dialogs / nested surfaces |
| `input` | `#131E30` | Input backgrounds |
| `border` | `#2A374B` | Hairlines, card borders |
| `borderStrong` | `#3D4F6B` | Secondary button border |
| `accent` | `#F5A623` | Brand orange, primary CTA |
| `accentPressed` | `#D98F14` | Pressed orange |
| `accentSoft` | `rgba(245,166,35,0.12)` | Tinted chips / icon wells |
| `text` | `#FFFFFF` | Primary text |
| `textSecondary` | `#AAB4C3` | Supporting text |
| `textMuted` | `#7C8798` | Placeholders / meta |
| `textInverse` | `#101827` | Text on orange |
| `success` | `#3CCB8B` | Open / verified |
| `danger` | `#F26D6D` | Errors / destructive |
| `info` | `#5B9DFF` | LOOKING / completed |

**Typography** — Plus Jakarta Sans, loaded in `src/app/_layout.tsx` via
`@expo-google-fonts/plus-jakarta-sans`. Variants: `display` (40/46, 800), `h1`
(30/38, 700), `h2` (24/32, 700), `h3` (19/26, 600), `body` (16/24, 400),
`bodyStrong` (16/24, 600), `bodySm` (14/21, 400), `label` (14/20, 600), `caption`
(12/18, 500), `overline` (11/16, 700, uppercase, 1.1 tracking).

**Spacing** — 4pt scale keyed numerically: `spacing[1]=4 … spacing[16]=64`.
**Radii** — `xs 6, sm 8, md 12, lg 16, xl 20, xxl 28, full 999`.
**Shadows** — `shadows.card`, `shadows.floating` (elevation on Android).
**Layout** — `screenPadding: 20`, `maxContentWidth: 560`, `minTouchTarget: 44`.

### 4.3 Reusable components (`src/components/ui/`, barrel-exported)

| Component | Notes |
|---|---|
| `Text` | Variants, semantic colors, weight override, alignment. |
| `Button` | primary / secondary / ghost / danger; sm/md/lg; loading, disabled, icon. |
| `IconButton` | surface / ghost / accent circular button. |
| `Input` | Label, required marker, hint, error, left icon, password eye, multiline. |
| `SearchInput` | Pill search field with clear button. |
| `Card` | Surface card, optional press, optional accent border. |
| `Avatar` | Image via `expo-image`, deterministic initials fallback, optional ring. |
| `Badge` | Tone-based pill with icon, sm/md. |
| `VerificationBadge` | Verified / pending / unverified wrapper. |
| `Chip` | Selectable filter pill. |
| `SectionHeader` | Title, subtitle, optional action link. |
| `ScreenHeader` | Back button, centered title/subtitle, right slot. |
| `Divider` | Hairline, optional centered label. |
| `EmptyState` | Icon well, title, message, optional action. |
| `ErrorState` | Danger icon well, message, retry. |
| `LoadingState` | Accent spinner, optional label, optional fill. |
| `Skeleton` | Pulsing placeholder block (composable). |
| `ConfirmDialog` | Modal, backdrop, destructive variant, loading state. |
| `Logo` | Orange rounded-square Z; optional wordmark + tagline. |

Layout shell: `src/components/layout/screen.tsx` — SafeAreaView, optional
ScrollView, optional pinned footer, and `KeyboardAvoidingView` with
`behavior="height"` on Android / `"padding"` on iOS.

### 4.4 Screens implemented

| Route | Status |
|---|---|
| `src/app/index.tsx` | **Entry gate**: spinner while the session/profile loads, Welcome when signed out, pending-verification when the profile is not `VERIFIED`, tabs when verified. |
| `src/app/_layout.tsx` | Font loading + splash gate, dark Stack, system background; registers the tab group and all placeholder routes. |
| `(auth)/welcome.tsx` | **Fully implemented** brand welcome screen, plus a dev-only "Preview app with demo data (dev)" link to `/(tabs)/home`. |
| `(auth)/sign-up.tsx` | **Implemented** real Supabase sign-up with `@dsce.edu.in` validation, terms, confirmation view and resend. |
| `(auth)/login.tsx` | **Implemented** real Supabase login; shows the resend action when the email is unconfirmed. |
| `(auth)/pending-verification.tsx` | **Implemented** holding screen: Check again, Resend, Sign out. Never shows the dashboard. |
| `(tabs)/_layout.tsx` | **5-tab shell**: Home, Explore, My Rides, Inbox (badge 3), Profile. Blocks any signed-in session whose profile is not `VERIFIED`; demo mode (no session) still allowed. |
| `(tabs)/home.tsx` | **Fully implemented** Home (see below). |
| `(tabs)/explore.tsx` | Honest `ComingSoon` placeholder (future batch). |
| `(tabs)/my-rides.tsx` | Honest `ComingSoon` placeholder (Batch D). |
| `(tabs)/inbox.tsx` | Honest `ComingSoon` placeholder (Batch E). |
| `(tabs)/profile.tsx` | **Implemented** account card (name, email, Verified badge) + Sign out behind a confirm dialog; demo card when signed out. Profile settings remain Batch F. |
| `find-ride.tsx` | **Implemented** search form. |
| `search-results.tsx` | **Implemented** results groups, filters, states. |
| `offer-ride.tsx` | Honest `ComingSoon` placeholder (Batch C). |
| `looking-for-ride.tsx` | Honest `ComingSoon` placeholder (Batch C). |
| `listing/[id].tsx` | **Implemented** OFFER/LOOKING detail + not-found state. |
| `notifications.tsx` | Honest `ComingSoon` placeholder (Batch E). |
| `(dev)/ui-kit.tsx` | Full component gallery + composed OFFER and LOOKING cards. |

Welcome screen contains: DSCE pill, Z mark, "zoomies" wordmark, tagline,
supporting line, Get started (→ sign-up), Log in (→ login), verified-students note,
a dev-only "View design system (dev)" link, and the dev demo preview link.

**Home screen (Batch A)**: greeting + avatar, notifications button with unread
count, two primary action cards (Find a ride / Offer a ride), a "Post a request
looking for a ride" row, suggested matches (stacked OFFER and LOOKING cards),
upcoming journeys, recent activity, and an Explore link. A
dev-only `DemoStateSwitch` toggles Ready / Loading / Empty / Offline so every
branch is observable. In Empty and Offline the quick actions are visibly
**disabled**; Offline shows a "Try again" retry that returns to Ready.

### 4.4a Phase 2 Batch A additions (mock data + components)

**`src/types/domain.ts`** — students, listings (discriminated `OfferListing` /
`LookingListing`), join requests, conversations, messages, notifications,
suggestions, activity items, journey helpers.

**`src/data/mock.ts`** — clearly marked development-only. Contains 9 fictional
DSCE students, 11 listings (OFFER and LOOKING), join requests, conversations,
messages, notifications, suggested matches, recent activity, and small helper
selectors (`getStudent`, `getListing`, `getSuggestedMatches`, journeys, etc.).
Dates are relative to "now" so the UI never looks stale. None of this is real.

**`src/lib/format.ts`** — `formatJourneyDate`, `formatClock`, `formatRelative`,
`formatMoney`, and related helpers used by cards and Home.

**New components**

| Component | Notes |
|---|---|
| `components/listing/listing-card.tsx` | Shared card for OFFER vs. LOOKING. Different accent, label, icon and CTA copy; seat/price line separated from creator row; route text wraps to 2 lines at 360dp. |
| `components/home/quick-action-card.tsx` | Large Home action card (icon, title, supporting line, disabled state). |
| `components/home/upcoming-journey-card.tsx` | Journey summary with date, time, route, role context. |
| `components/home/activity-row.tsx` | Compact activity line with icon well and timestamp. |
| `components/dev/demo-state-switch.tsx` | Dev-only Ready / Loading / Empty / Offline selector. Git-visible but clearly marked dev-only. |
| `components/dev/coming-soon.tsx` | Honest placeholder shell naming the batch that will build the screen. |

### 4.4b Phase 2 Batch B additions (Find a Ride + results + detail)

**Search engine — `src/lib/search.ts`**

- `SearchQuery` / `SearchResult` types plus query-string parse and serialise helpers.
- `searchListings()` matches origin, destination, date, time window, travellers,
  transport preference and optional budget against the mock listings.
- Results carry a 0–100 score and human-readable reasons (“Same destination ·
  Same pickup point · Same day · 1 seat left · Verified student”).
- LOOKING results are partitioned into **individual students** and **potential
  shared-cab groups**; every group result is always labelled
  **“Not a confirmed ride.”**
- Sorting supports Best match and Soonest. Budget only participates when the
  search supplies one.

**Routes**

| Route | Notes |
|---|---|
| `src/app/find-ride.tsx` | Composes the search form. |
| `src/app/search-results.tsx` | Composes results. A flat file avoids the Expo Router file/directory conflict with `find-ride.tsx`. |
| `src/app/listing/[id].tsx` | Loads the mock listing by id and renders the detail view, or a not-found state. |
| `src/app/_layout.tsx` | Registers `search-results`. |

**New feature components**

| Component | Notes |
|---|---|
| `components/find-ride/search-form.tsx` | Origin/destination with swap, date chips, flexible-dates toggle, time window, travellers stepper, transport preference, optional budget, validation and a visibly disabled submit with an inline hint. |
| `components/find-ride/results-view.tsx` | Search summary, filters, sort, three result groups, and Ready/Loading/Empty/Offline dev states. |
| `components/find-ride/result-group.tsx` | Orange rail for OFFER, blue rail for individual LOOKING, dashed blue rail for shared-cab suggestions. |
| `components/find-ride/transport-options.ts` | Shared labels/icons for transport preferences. |
| `components/listing/listing-detail-view.tsx` | Type banner, creator + verification disclaimer, route/distance, date/time, seats or travellers, contribution or budget, pickup/notes, correct CTA, and preview-only notices. |

**New reusable primitives** (barrel-exported and added to the dev UI kit):
`OptionGroup`, `QuantityStepper`, `ToggleRow`, `InfoRow`.

`src/lib/format.ts` gained `dateOnlyFromOffset()` and `formatFullDate()`.

Both detail CTAs are deliberately **previews**, not real actions:
OFFER says “Preview only — join requests arrive in Batch D. No request has been
sent to …”; LOOKING says “Messaging arrives in Batch E. This is a suggestion, not
a confirmed ride. Nothing has been sent.”

### 4.4c Phase 3 — Supabase auth (live)

**Backend (applied, not a draft):** Supabase project `wvcocqtfwdsljxclutjd`.
`0001_core_schema.sql` and `seed.sql` were applied with `db push`. `GET
/rest/v1/colleges` returns 200 with the DSCE row. Custom SMTP is Resend with the
sending domain `auth.lilratstudios.in` and sender
`noreply@auth.lilratstudios.in`; **Confirm email is ON** and must stay ON.

Installed dependencies:

- `@supabase/supabase-js` `^2.119.2`
- `@react-native-async-storage/async-storage` `2.2.0`
- `react-native-url-polyfill`

**`src/lib/supabase.ts`** exposes `supabaseConfig`, `getSupabaseClient()` and
`requireSupabaseClient()`. The client is created lazily, persists sessions with
AsyncStorage, uses `detectSessionInUrl: false` (Expo Go cannot process the URL),
and stays `null` until both `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` exist. Only the anon/publishable key is in
`.env.local`; it is git-ignored and never printed.

**`src/lib/auth.ts`** now owns:

- `signUpStudent` — validates the college email, passes `full_name`/college in
  metadata, and starts the resend cooldown when no session comes back;
- `signInStudent`, `signOutStudent`;
- `fetchMyProfile` — reads the signed-in user's own `profiles` row;
- `resendConfirmationEmail` + `getResendCooldownSeconds` — a module-level
  `Map<email, timestamp>` enforces a real 60-second cooldown across screens, and
  the timestamp is recorded **before** the network call so rapid taps cannot
  hammer SMTP;
- `isEmailNotConfirmedError`, and `authErrorMessage` mapping for unconfirmed
  email, already-confirmed, user-not-found, SMTP/trigger failures, "database
  error saving new user", signups disabled, and rate limits.

**`src/components/auth/auth-provider.tsx`** holds the session plus
`profile`/`isProfileLoading`/`profileError`/`refreshProfile`. The profile is
re-fetched whenever the signed-in user id changes, so a session restored from
AsyncStorage on a cold start is still gated. Sign-out clears both session and
profile state.

**Gate:** `src/app/index.tsx` renders a spinner while loading, Welcome when there
is no session, `pending-verification` when the profile is not `VERIFIED`, and the
tabs only when it is. `(tabs)/_layout.tsx` repeats the check as defence in depth;
a **sessionless demo mode is still allowed** so design review keeps working.

**Screens:** sign-up and login are real; both navigate to `/` so the gate decides.
Sign-up shows a "Check your email" confirmation view with the shared
`ResendConfirmation` button. Login shows that same button only when Supabase
returns "email not confirmed". `pending-verification` offers Check again,
Resend and Sign out. The Profile tab shows the real account card and a Sign out
confirm dialog. Home greets the signed-in student by their real profile name and
falls back to the mock persona in demo mode.

`supabase/migrations/0001_core_schema.sql` (applied):

- enums for verification, listing type, transport, listing status, request status,
  membership;
- `colleges` (email-domain rules live in the database);
- `profiles` with auth triggers that set college-domain verification;
- `travel_listings` with CHECK constraints enforcing valid OFFER and LOOKING field
  combinations;
- `join_requests` with a partial unique index preventing duplicate active requests;
- `ride_members` as the authoritative seat ledger, with **no client write policy**;
- RLS on every table: same-college discovery, verified-only posting/requesting,
  creator-only updates, requester/host request visibility, and protection against
  clients changing profile identity or verification fields.

`supabase/seed.sql` adds DSCE and `dsce.edu.in`. `supabase/README.md` documents the
setup commands and the live state.

**Not done in Phase 3 yet:** no RPCs, no seat-allocation transaction, no real
listings/requests/messaging data (those are Phases 4–5), and no deep-link return
from the confirmation email (Step 7 was deliberately deferred). The email link
opens a web page and the student returns to the app manually — acceptable while
the app runs in Expo Go.

Validation at this checkpoint: `npx tsc --noEmit` and `npx expo lint` both exit 0.
On the emulator: Welcome, demo Home, Profile demo card, wrong-password error,
sign-up domain rejection, a **real sign-up for `1ds24cs143@dsce.edu.in`** that
reached the "Check your email" screen with a 55-second resend cooldown, login
after confirmation, cold-restart session restore, Profile with the real account
and Verified badge, and sign-out back to Welcome. A REST password grant confirmed
`email_confirmed_at = 2026-11-29T05:41:24Z` and `verification_status = VERIFIED`.

### 4.5 Verified on the Android emulator

Everything below was actually run, not inferred from compilation:

Phase 1:

- App boots in Expo Go on `Medium_Phone_API_37.0` (API 37, 1080×2400).
- Plus Jakarta Sans and the navy/orange palette render correctly.
- Welcome layout at 1080×2400.
- Get started → Sign up placeholder route.
- Modal navigation → design system; back returns to Welcome.
- Long-content scrolling through the gallery.
- Inputs: focus ring, hint text, error state, multiline, email keyboard with `@`.
- **Keyboard avoidance:** focused field remains above the IME; form stays scrollable.
- Confirm dialog: backdrop, message, "Keep journey" / destructive "Cancel journey".

Phase 2 Batch A:

- All five tabs open, with correct active styling; Inbox shows badge **3**.
- Home renders greeting, avatar, notification entry, both action cards, the
  looking-request row, suggested OFFER + LOOKING cards, upcoming journeys, and
  recent activity.
- Loading, Empty and Offline states render; quick actions disable in Empty/Offline;
  "Try again" restores Ready.
- Listing card → `listing/[id]` placeholder; "Looking for a ride?" → its
  placeholder; notifications button → `notifications` placeholder.
- Profile → "Back to welcome" returns to Welcome.
- **360dp layout check** (temporary density change, then reset to 420): no
  overflow; route names wrap and the tab bar remains usable.
- ListingCard truncation bug found on-device and fixed (seat/price line no longer
  collides with the creator row).
- `npx tsc --noEmit` → 0 errors.
- `npx expo lint` → 0 errors.

Phase 2 Batch B:

- Find a Ride opens with origin prefilled “DSCE Main Gate”, date chips, flexible
  toggle, time-window chips, travellers, transport and budget.
- Search is visibly disabled with “Add a destination to search.”; typing
  “Airport” and dismissing the keyboard enables it.
- Submitting opens Search results with the summary “DSCE Main Gate → Airport”,
  “Tue, 24 Nov · Any time of day · 1 traveller”, and **4 of 4 matches**.
- Three distinct groups render: **Rides with seats (3)**, **Students looking (0)**
  with its empty message, **Potential shared-cab groups (1)** with the
  **“Not a confirmed ride”** badge and dashed blue rail.
- Match scores and reasons render (80%, 80%, 66%, 78%) with real reason strings.
- Filters observed: Personal vehicle → **1 of 4 matches**; Verified students only
  toggles; Sort → Soonest reorders the group so the 5:45 PM ride appears first.
- Dev states observed: Loading skeleton + label, Empty (“No matches for this
  search” + Edit search), Offline (“Couldn't load results” + Try again). Ready
  restores results.
- OFFER detail: orange **RIDE OFFER / Seats are available** banner, Open status,
  route with “Approx. 34 km”, date, 6:00 PM ±10 min, “1 of 3 seats available”,
  Personal vehicle, **₹300 suggested contribution**, creator Priya Sharma with
  Verified + DSCE badges, verification disclaimer, pickup point, host notes,
  no-payments footer. “Request to join” shows the Batch D preview notice.
- LOOKING detail: blue **LOOKING FOR A RIDE** banner, “This student does not have
  confirmed transport yet…”, **Not a confirmed ride** badge, 2 travellers, Shared
  cab, **₹300 budget**, creator Meera Nair, notes, “Suggestion only · Not a
  confirmed ride.” footer. “Coordinate with Meera” shows the Batch E preview notice.
- **360dp check** via temporary `wm size 960x2133` (1080×2400 @ 420dpi): filters
  wrapped cleanly and cards stayed inside the screen. The shared-cab group title
  truncated to “Potential shared-cab gr…” — fixed to allow two lines; re-checked
  after Fast Refresh and the full title now wraps. Size reset to 1080×2400.
- Emulator instability observed: System UI ANR after one cold boot and the qemu
  process died three times during testing. Cold boot with `-no-snapshot-load`
  restored it each time. No AVD configuration was changed.
- `npx tsc --noEmit` → 0 errors; `npx expo lint` → 0 errors (both re-run after the
  final 360dp fix).

Phase 3 auth (29 Nov 2026):

- App relaunched into Welcome; "Preview app with demo data (dev)" still opens the
  mock Home, and the Profile tab shows the demo card with "Back to welcome".
- Login with a bad password shows "Email or password is incorrect." and stays on
  the form.
- Sign-up rejects `student@gmail.com` with "Use your @dsce.edu.in email." and keeps
  Create account disabled.
- **Real sign-up** for `1ds24cs143@dsce.edu.in` (name "Zoomies Test") reached the
  "Check your email" screen, which shows the lowercased address, the
  "Verification required" badge, "Resend in 55s" (the shared cooldown), and the
  "Go to log in" action. The confirmation email was accepted by Resend.
- Owner clicked the link. A REST password grant then returned HTTP 200 with
  `email_confirmed_at = 2026-11-29T05:41:24.861387Z`, and the profile read returned
  `verification_status: "VERIFIED"` with the correct `college_id` — the
  `on_auth_user_confirmed` trigger works.
- Logging in through the app opened the dashboard directly. Force-stopping Expo Go
  and relaunching restored the session and went straight to the dashboard (no
  Welcome flash observed after the loading state).
- Profile tab showed the real account card: "Zoomies Test",
  `1ds24cs143@dsce.edu.in`, green **Verified student** badge, Sign out.
- Sign out opened the confirm dialog; confirming returned to Welcome and cleared
  the session.
- After signing in again, Home greeted "Hey, Zoomies" with a "ZT" avatar — the
  real profile name replaced the mock persona; demo mode still shows the mock one.
- `tsc` + `lint` clean after the auth work.

**Not yet exercised (Phase 3):** the pending-verification screen with a real
confirmed-but-`UNVERIFIED` session (needs a non-DSCE test user or a manual profile
change, i.e. owner approval), and the resend button actually firing a second email
(only the cooldown countdown was observed; the account was already confirmed).
Login while unconfirmed was not re-tested after the first attempt was cut off by an
emulator restart.

**Not yet exercised (all phases):** keyboard at 360dp, detail screens at 360dp,
the listing not-found state, very large font scaling, landscape (app is portrait),
iOS (requires macOS/cloud), real offline/network behaviour outside auth.
Offer/Looking wizards and Batches C–F are still placeholders.

### 4.6 Bugs and issues fixed during Phase 1

1. **Template auto-created a Git repo** during the first setup. The project is a normal git repository.
2. **`@expo/vector-icons` not a direct dependency in SDK 58** → installed via
   `npx expo install`.
3. **ESLint could not resolve packages** → added
   `eslint-import-resolver-typescript` and configured the resolver.
4. **RN 0.88 type changes** → `StatusBar` no longer accepts `backgroundColor`;
   `StyleSheet.absoluteFillObject` missing; `TextInput` ref type changed. Fixed.
5. **React Compiler lint rule** flagged `useRef(...).current` during render in
   `Skeleton` → switched to lazy `useState`.
6. **Welcome halo looked like a hard-edged disc** → removed.
7. **Icon-button row overflowed its card** (the `+` was clipped) → restructured.
8. **Keyboard hid the focused field on Android** — the window was not resizing, so
   `KeyboardAvoidingView` with no Android behavior did nothing. Fixed with
   `behavior="height"` on Android. Re-tested successfully.

Environment-only issues (not app bugs): Gboard's IME wedged and needed a cold boot;
Expo Go showed a floating dev-menu gear (not our UI); `10.0.2.2:8081` failed after
a cold boot while the LAN URL worked.

### 4.6a Bugs and issues fixed during Phase 2 Batch A

1. **`ListingCard` price/seat line truncated** (price and capacity collided with
   the creator row) → moved capacity to its own row and removed the fixed
   `maxWidth` on the price column.
2. **Route names clipped at 360dp** → `numberOfLines={2}` on origin/destination.
3. **`Tabs` does not accept `initialRouteName`** in this Expo Router version →
   removed it; `index`/redirect order handles the entry point.
4. **Metro manifest advertised `127.0.0.1`**, so Expo Go on the emulator spun on
   its splash screen → launched via the LAN URL `exp://192.168.29.179:8081`.
5. **Emulator instability** (Android system ANR twice, then a qemu process death)
   → cold boot with `-no-snapshot-load`; no AVD config was changed.
6. **After a density change Expo Go restarted and re-downloaded the bundle** —
   expected; wait ~30s before screenshotting.

### 4.6b Bugs and issues fixed during Phase 2 Batch B

1. **Shared-cab group title truncated at 360dp** (“Potential shared-cab gr…”) →
   `ResultGroup` title now allows two lines; verified after Fast Refresh.
2. **Temporary density change restarted Expo Go** and re-downloaded the bundle →
   used `wm size` for the 360dp check instead, which relaid out without restarting.
3. **Emulator/qemu died repeatedly during long UI walks** → cold boot with
   `-no-snapshot-load`; no app crash was observed in Metro logs.

### 4.7 Known noise

Metro logs repeated warnings about Reanimated shared values in inline styles. They
were present while using only standard components and did not affect behaviour;
they appear to originate inside a library (likely Expo Router internals). Do not
"fix" this by rewriting our components unless a real visual/behaviour bug appears.

---

## 5. Pending work

### 5.1 Phase status

| Phase | Status |
|---|---|
| 0 — Product/architecture plan | ✅ Complete, approved |
| 1 — Foundation, theme, UI kit, welcome | ✅ Complete, emulator-verified |
| **2 — All screens with mock data** | 🟡 **In progress — Batches A & B done** |
| 3 — Supabase schema, RLS, auth, persistence | ✅ **Auth complete and verified end-to-end**; RPCs/real data belong to Phase 4 |
| 4 — Matching, requests, atomic seats, lifecycle | ⬜ Not started |
| 5 — Messaging, notifications, push dev build | ⬜ Not started |
| 6 — Safety, security, concurrency tests | ⬜ Not started |
| 7 — Release preparation | ⬜ Not started |
| 8 — iOS readiness | ⬜ Not started |

Phase 2 batches:

| Batch | Scope | Status |
|---|---|---|
| A | Mock data, tab shell, Home | ✅ Done, verified |
| B | Find a Ride form, results, listing detail | ✅ Done, verified |
| C | Offer wizard, Looking wizard, review | ⬜ Not started |
| D | My Rides, incoming requests, join modal | ⬜ Not started |
| E | Inbox, conversation, notifications | ⬜ Not started |
| F | Profile, settings, privacy, blocked, legal, report | ⬜ Not started |

### 5.2 Phase 2 — unfinished UI (the immediate work)

Build with **realistic mock data only** — auth is the only real network path until
Phase 4.

1. ~~**Tab navigation** — 5 tabs: Home, Explore, My Rides, Inbox, Profile.~~ ✅ A
2. ~~**Home** — greeting, primary actions, recommended matches, upcoming journeys,
   recent activity, notification entry point.~~ ✅ A
3. ~~**Find a Ride** — origin, destination, date, time, flexibility, travellers,
   transport preference, optional budget, search.~~ ✅ B
4. ~~**Search results** — three visually distinct groups: rides with seats, students
   looking, potential shared-cab groups; match score/reasons; filters.~~ ✅ B
5. **Offer a Ride** — multi-step wizard: transport → route/pickup → when →
   seats/contribution/notes → review/publish. ← **Batch C**
6. **Looking for a Ride** — multi-step wizard: route → when/people → preference/
   budget/notes → review. ← **Batch C**
7. ~~**Listing detail** — type clearly visible; creator + verification; route; time;
   seats/travellers; contribution; pickup; notes; correct CTA (join vs coordinate).~~
   ✅ B
8. **Join request modal** — seats, message, validation. ← **Batch D**
9. **My Rides** — segments: Hosting, Joined, My requests; statuses. ← **Batch D**
10. **Incoming requests** — approve/reject UI with confirmation (mock state only).
    ← **Batch D**
11. **Inbox + conversation** — list and thread UI with mock messages. ← **Batch E**
12. **Notifications** — grouped, unread styling. ← **Batch E**
13. **Profile, Edit profile, Settings, Privacy, Blocked users, Legal**. ← **Batch F**
14. **Report modal** — reason picker, description, submit. ← **Batch F**
15. **States everywhere** — loading, empty, error, offline, success, disabled,
    validation errors. Small-screen and keyboard checks.

**Phase 3 is done for auth.** Sign-up, email confirmation (web link + manual
return), login, session persistence, the verified-student gate, the pending
screen, and sign-out all work against the live Supabase project. Keep the mock
demo working; it is still the fastest way to review design.

**Phase 2 Batch C** (Offer/Looking wizards) is the next unfinished UI batch. The
other backend path is Phase 4 (RPCs, atomic seat allocation, real listings). The
owner should choose one before the next session starts.

### 5.3 Explicitly not done

- Real listings, matching, join requests, seat allocation, messaging, and
  notifications (Phases 4–5). The dashboard still renders mock data.
- Profile editing, settings, privacy, blocked users, legal screens, report modal
  (Batch F).
- Offer/Looking wizards, My Rides, Inbox (Batches C–E).
- Deep-link return from the confirmation email (Step 7) — deferred while using
  Expo Go.
- App icon and splash artwork (still Expo defaults) — Phase 7.
- Map picker (P1).
- Push notifications / dev build (Phase 5).
- iOS build or testing.
- Removal of the dev-only UI-kit link and screen (do this before release).

---

## 6. Backend (LIVE for Phase 3 auth)

> The Supabase project exists, the core schema/RLS migration and seed are applied,
> and auth works end-to-end (see §4.4c). Tables below that are not in the first
> migration (messaging, notifications, reports, blocks, listing events, device
> tokens) are still **planned**, not created.

### 6.1 Platform

Supabase: PostgreSQL, Auth, Row Level Security, Realtime, Storage, Edge Functions.
The live project is `wvcocqtfwdsljxclutjd.supabase.co`. Secrets go in `.env.local`
only; the client uses the anon/publishable key, never the service-role key.
Custom SMTP is Resend (`auth.lilratstudios.in`, sender
`noreply@auth.lilratstudios.in`) with "Confirm email" ON.

### 6.2 Tables

| Table | Purpose / key fields |
|---|---|
| `colleges` | `id`, `name`, `city`, `email_domains text[]`, verification rule, `status`, `created_at`. Multi-college from day one. |
| `profiles` | `id` FK → `auth.users`, `college_id`, `full_name`, `email`, `profile_image`, `course`, `year`, `bio`, `verification_status`, `created_at`. Named `profiles` to avoid confusion with `auth.users`. |
| `travel_listings` | `id`, `creator_id`, `college_id`, `listing_type`, `transport_type`, origin/destination + coordinates, `departure_date`, `departure_time`, `flexibility_minutes`, `seats_available`, `traveller_count`, `budget`, `expected_contribution`, `notes`, `status`, timestamps. CHECK constraints enforce OFFER vs LOOKING field rules. |
| `join_requests` | `id`, `listing_id`, `requester_id`, `passenger_count`, `message`, `status`, timestamps. Partial unique index prevents duplicate active requests. |
| `ride_members` | `id`, `listing_id`, `user_id`, `seats_reserved`, `membership_status`, `joined_at`. Authoritative seat ledger. |
| `conversations` | `id`, `listing_id`, `created_at`. One coordination thread per listing (and for LOOKING↔LOOKING groups). |
| `conversation_members` | `conversation_id`, `user_id`. The only messaging permission. |
| `messages` | `id`, `conversation_id`, `sender_id`, `body`, `created_at`, `read_at`. |
| `notifications` | `id`, `user_id`, `type`, `title`, `body`, `related_listing_id`, `related_request_id`, `read_at`, `created_at`. Private per recipient. |
| `reports` | `id`, `reporter_id`, `reported_user_id`, `listing_id`, `reason`, `description`, `status`, `created_at`. Not publicly readable. |
| `blocks` | `blocker_id`, `blocked_id`, `created_at`. Enforced in discovery/messaging, not just UI. |
| `listing_events` (planned) | Append-only audit of status changes, approvals, cancellations. |
| `device_tokens` (planned) | Push targets per device, registered in Phase 5. |

Relationships: college → profiles → listings → requests/members; listing →
conversation → members → messages; users → notifications, reports, blocks.

### 6.3 Authentication and college verification

- Supabase Auth email/password — **implemented**.
- Sign-up collects full name, college, college email, password, terms acceptance.
- Verification is **backend-enforced**: a database trigger/function checks the
  email domain against `colleges.email_domains` for the selected college and sets
  `profiles.verification_status`. Confirming the email fires
  `on_auth_user_confirmed`, which flips `UNVERIFIED → VERIFIED` for a matching
  domain.
- The app only opens the dashboard when the loaded profile is `VERIFIED`; a signed
  session that is not verified is held on the pending screen. Posting or requesting
  will also require `VERIFIED` in RLS (Phase 4).
- Password reset via Supabase Auth email — **not built in the UI yet**.
- Custom SMTP is configured (Resend); "Confirm email" must stay ON.

### 6.4 RLS and authorization

- RLS enabled on every table from the first migration; deny by default.
- Profiles: public fields readable to authenticated students; only the owner can
  update their own allowed fields.
- Listings: readable to same-college verified students (subject to blocks); only
  the creator can update/cancel.
- Join requests: requester sees their own; host sees requests for their listings.
- Approvals only via a `SECURITY DEFINER` RPC that checks host ownership.
- Conversations/messages: members only.
- Notifications: recipient only.
- Reports: reporter (and moderators via service role) only.
- Blocks: respected in every search/match/message path.

### 6.5 RPCs / database functions (planned)

| Function | Responsibility |
|---|---|
| `search_listings(...)` | Ranked feed with score + reasons. |
| `suggest_matches(listing_id)` | Same engine seeded from a listing. |
| `request_to_join(...)` | Validate OPEN, seats, self-join, duplicates, blocks → PENDING. |
| `respond_to_request(request_id, approve)` | `SELECT … FOR UPDATE` on the listing row; seat math; membership; status → FULL; notification. |
| `cancel_request` / `leave_ride` | Release seats safely. |
| `set_listing_status(...)` | Enforce the legal transition matrix. |
| `open_listing_conversation(...)` | Create/reuse thread; authorized members only. |
| `express_interest(...)` | LOOKING↔LOOKING coordination thread; **no seat semantics**. |
| `report_user` / `block_user` | Safety primitives. |

**Atomic seat allocation** is mandatory. Two approvals for the last seat must
produce exactly one success. Implement inside a transaction with row-level
locking, never as separate client updates. Verify with two concurrent sessions.

**Seat invariant:** `seats_available = total_seats − SUM(ride_members.seats_reserved)`
after every operation.

### 6.6 Matching engine (planned)

Hard filters: same college, not blocked, not self, OPEN, date compatible, enough
seats, destination normalised match. Then a 0–100 score, for example:

- Destination 40 · pickup proximity 20 · time-window fit 20 · date fit 10 ·
  budget fit 5 · trust/verification 5.

Return `match_reasons text[]`. Keep weights in one place so they can be tuned
without a rewrite. Coordinates optional in MVP; Google Maps arrives in P1 without
changing the scoring contract.

### 6.7 Messaging and notifications

- Listing-scoped group conversation created when the first request is approved.
- Realtime via Supabase channels; message history persisted.
- In-app `notifications` rows for request received/approved/rejected, new message,
  listing change, cancellation, match suggestion.
- Expo push requires a **development build** (Expo Go on Android no longer supports
  remote push). In-app notifications must work without push.
- LOOKING↔LOOKING conversations must be labelled **"Not a confirmed ride"**.

---

## 7. Development environment

### Machine

- Windows PC, VS Code, Android Studio + Android SDK.
- Node **v24.16.0**, npm **11.13.0**, Git **2.49.0** (installed but **unused** here).
- Android SDK at `%LOCALAPPDATA%\Android\Sdk`.
- `ANDROID_HOME` / `ANDROID_SDK_ROOT` are **not set** in the shell.
- `adb` and `emulator` are **not on PATH**; call them by full path or add the SDK
  paths to PATH.

### Emulator

- AVD: **`Medium_Phone_API_37.0`** (only AVD present).
- Android API **37**, screen **1080×2400**.
- Expo Go installed (`package:host.exp.exponent`).
- Start it from Android Studio Device Manager, or:

```powershell
Start-Process "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" `
  -ArgumentList '-avd','Medium_Phone_API_37.0'
```

Wait for boot:

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb wait-for-device
& $adb shell getprop sys.boot_completed   # expect 1
```

### Running the app

```powershell
cd C:\dev\zoomies
npx expo start          # or: npm start
# press "a" to open on the running emulator
```

Or `npm run android`. If Expo Go fails to connect, or hangs on its splash while
Metro is clearly running, launch the deep link with the current LAN IP (Expo prints
it; also `Get-NetIPAddress -AddressFamily IPv4`) instead of `10.0.2.2`. Metro's
manifest can advertise `127.0.0.1`, which the emulator cannot reach:

```powershell
& $adb shell am start -a android.intent.action.VIEW -d "exp://<LAN-IP>:8081"
```

### Keyboard testing on the emulator

The AVD has a hardware keyboard, so the soft keyboard may not appear. Enable it:

```powershell
& $adb shell settings put secure show_ime_with_hard_keyboard 1
```

If Gboard wedges (keyboard reported shown but not drawn), cold boot the emulator
with `-no-snapshot-load`. This is an emulator issue, not an app issue.

### Useful verification commands

```powershell
cd C:\dev\zoomies
npx tsc --noEmit
npx expo lint
npx expo-doctor        # optional dependency/config health check

# screenshots
& $adb shell screencap -p /sdcard/shot.png
& $adb pull /sdcard/shot.png "$env:TEMP\shot.png"

# tap by device pixels (1080x2400)
& $adb shell input tap 540 1200

# find real tap targets instead of guessing
& $adb shell uiautomator dump /sdcard/ui.xml
& $adb pull /sdcard/ui.xml "$env:TEMP\ui.xml"
```

Note: Expo Go's floating gear icon is its dev menu, **not** part of Zoomies.

---

## 8. Design guidelines

### Brand

- Name always lowercase: **zoomies**. Tagline: **"Your journey, your people."**
- Personality: modern, youthful, confident, friendly, premium, trustworthy, social
  without being childish.
- Avoid: generic taxi-app styling, heavy gradients, many bright colors, cluttered
  cards, dense forms, unnecessary animation.

### Visual language

- Deep navy background (`#101827`) with orange (`#F5A623`) as the single accent.
- Cards on `#172235` with `#2A374B` hairlines; 16px radius; restrained elevation.
- Generous spacing; one clear primary action per screen.
- Type: Plus Jakarta Sans. Tight tracking on large headings; comfortable body.
- Icons: Ionicons only, 15–26px depending on context.
- Touch targets ≥ 44×44.
- Status color semantics: success = open/verified, accent = full/offer, info =
  looking/completed, danger = cancelled/error, neutral = closed/unverified.

### UX principles

1. Student-first, not taxi-first.
2. Trust through college verification and privacy-conscious profiles.
3. Posting or finding a ride must be fast.
4. Transparency: time, route, pickup, seats, contribution always visible.
5. The host controls who joins.
6. Safety: report, block, least-privilege data access.
7. OFFER and LOOKING must never look the same.
8. LOOKING↔LOOKING is never presented as a confirmed ride.
9. Every screen handles loading, empty, error, offline, and disabled states.
10. Android first; nothing Android-only in shared logic.

### Reuse rules

- Use existing primitives before creating new ones.
- If a new pattern repeats twice, extract a component into `src/components/ui`.
- Update `(dev)/ui-kit.tsx` when adding primitives so the visual language stays
  reviewable in one place.

---

## 9. Critical instructions for the next agent

1. **Read this document and inspect the code before changing anything.** The code
   is the source of truth if they disagree.
2. Work **only** inside `C:\dev\zoomies`.
3. **Never** open, modify, move, delete, or connect to `C:\Users\pragy\zoomies` or
   its GitHub repository.
4. **Do not** initialise Git, commit, configure remotes, or push. The owner must
   authorise this explicitly.
5. The Supabase project is live and Phase 3 auth is verified. **Do not modify the
   database schema, rerun migrations, or change Auth/dashboard settings without
   asking the owner.** Never expose the service-role key to the client.
6. Do not recreate the Expo project or reinstall dependencies unless something is
   genuinely broken. Inspect `package.json` and `node_modules` first.
7. Preserve the architecture: routes in `src/app`, UI in `src/components/ui`,
   tokens in `src/constants/theme.ts`, aliases `@/*`.
8. Preserve the design system. Do not introduce a second color/spacing system.
9. Phase 3 auth is complete and verified. Do not redo Phase 1, Batch A/B, or the
   auth work. The next unit is either **Phase 2 Batch C** (Offer/Looking wizards)
   or **Phase 4** (RPCs, atomic seats, real listings) — ask the owner which.
10. Explain changes and commands in beginner-friendly language, step by step.
11. Ask before major architectural decisions (state management library, new native
    dependency, auth approach, schema shape).
12. Prefer Expo-supported, cross-platform libraries. Avoid Android-only code.
13. Run `npx tsc --noEmit` and `npx expo lint` after changes.
14. **Test on the Android emulator** — do not claim a screen works because it
    compiles. Report what was actually observed, including failures.
15. Do not claim features are implemented when they are mocked or placeholders.
16. Keep secrets out of source; `.env.local` only.
17. **Manage context deliberately.** Before context reaches ~60% used, stop
    starting new work and follow the Checkpoint protocol (§11). Do not wait until
    you are nearly out of tokens.
18. The live Supabase project already exists. Do not create another project, change
    Auth settings, or edit applied migrations without the owner's approval.

---

## 10. Exact next steps

Phase 3 auth is done. Pick one direction with the owner:

**Option A — Phase 2 Batch C (UI, mock-only):** build the Offer wizard and the
Looking wizard with review steps, validation, and honest "preview only" publish
behaviour, reusing the existing primitives and mock data. Verify on the emulator at
1080×2400 and 360dp.

**Option B — Phase 4 (backend):** add RPCs and transactions for listing
create/update, join requests, and **atomic seat allocation** in `ride_members`;
then wire the real listing list/detail reads and keep mock data only as a dev
fallback. New migrations only — never edit an applied one.

In either case:

1. Read this file, then inspect the auth files and `supabase/` before changing
   anything.
2. Keep the verified-student gate and the demo entry intact.
3. Run `npx tsc --noEmit` and `npx expo lint`; test on the emulator; checkpoint.

Optional small task first: ask the owner whether a throwaway non-DSCE test user may
be created so the pending-verification screen can be exercised for real.

---

## 11. Checkpoint protocol (context discipline)

This project is built in sessions, and sessions run out of context. **A checkpoint
is part of the work, not an interruption.** Follow this protocol so a fresh session
can always resume without guessing.

### When to checkpoint

Checkpoint **before context reaches ~60% used** — or sooner if:

- you are about to start a large batch of screens,
- the emulator is in a broken state you cannot quickly fix,
- the user asks for a handover,
- you notice answers getting shorter or you are re-reading files you already read.

Do **not** start a new screen or file after the trigger. Finish the current atomic
step first.

### Steps (in order)

1. **Leave the code runnable.** Finish the file you are editing. If you cannot
   finish it, revert to the last state that compiled. Never leave a half-written
   file or a broken import.
2. **Verify what exists.** Run:
   ```powershell
   cd C:\dev\zoomies
   npx tsc --noEmit
   npx expo lint
   ```
   Record the real result. If the app is runnable, open it on the emulator and
   check the screens you touched. Record what you actually observed — including
   what you did **not** test.
3. **Update this handover** (`ZOOMIES_HANDOVER.md`):
   - "Last updated" date and top status line.
   - **RESUME HERE** block: the exact next action, batch name, and any known blocker.
   - Phase status table (§5.1).
   - Completed work (§4): new screens, components, mock data, fixes.
   - Pending work (§5): what remains in the current phase.
   - Appendix A: move claims between *verified* and *assumed* honestly.
   - Any new gotcha in Appendix B.
4. **Add a Session log row** (top of this document).
5. **Update `NEXT_SESSION_PROMPT.md`** only if the boundaries, task, or starting
   point changed. Otherwise it can stay as-is.
6. **Tell the user explicitly:**
   > "Checkpoint written. Start a fresh session and paste `NEXT_SESSION_PROMPT.md`."

### Rules

- Never claim work is tested when it was not run on the emulator.
- Never mark a phase complete with failing `tsc` or `lint`.
- Prefer a smaller verified increment over a larger unverified one.
- The handover must be accurate enough that a new agent can continue **without
  reading the old chat**.
- Do not create a Git commit or Supabase project as part of a checkpoint.

---

## Appendix A — What is verified vs. assumed

| Claim | Evidence |
|---|---|
| App runs on the emulator | Observed via screenshots on `Medium_Phone_API_37.0`. |
| Welcome screen matches brand | Observed. |
| Navigation works | Welcome → Sign up, Welcome → UI kit, back; Profile → Welcome. |
| Keyboard avoidance works | Focused field observed above the IME after the fix. |
| Dialog works | Opened and dismissed on device. |
| 5-tab shell + Inbox badge | All tabs tapped on device; badge shows 3. |
| Home screen sections | Greeting, actions, suggested OFFER/LOOKING cards, journeys, activity observed. |
| Home state branches | Loading / Empty / Offline / retry observed via the dev switch. |
| Disabled actions | Visibly disabled in Empty and Offline; no action fires. |
| Placeholder routes | Offer, Looking, Explore, My Rides, Inbox, notifications opened as placeholders; find/results/detail are real now. |
| 360dp layout (Batch A) | Temporary density change; layout held; routes wrapped; density reset. |
| Typecheck/lint clean | `npx tsc --noEmit` and `npx expo lint`, both exit 0. |
| Exact dependency versions | Read from `package.json` / `npm ls`. |
| No git repo | `Test-Path .git` → False. |
| Supabase dependencies installed | `@supabase/supabase-js`, AsyncStorage, and URL polyfill are in `package.json`; install succeeded. |
| Mock data is fictional | 9 invented students, all in `src/data/mock.ts`, marked dev-only. |
| Find a Ride form + validation | Observed: prefilled origin, disabled Search + hint, typing destination enabled Search, navigation to results. |
| Results groups/counts | Observed 3 / 0 / 1 groups with the “Not a confirmed ride” badge on the shared-cab group. |
| Results filters/sort | Observed Personal vehicle → 1 of 4; Verified toggle; Soonest reordered cards. |
| Results loading/empty/offline | Observed via the dev switch; Try again restored results. |
| OFFER and LOOKING detail | Both opened and scrolled; banners, seats/travellers, contribution/budget, notes and CTAs observed. |
| Detail CTAs are previews | Tapping each CTA showed its explicit “nothing sent” notice. |
| Batch B 360dp layout | `wm size 960x2133`; truncation found and fixed, then re-checked. |
| Batch B typecheck/lint | `npx tsc --noEmit` and `npx expo lint`, both exit 0. |
| Guarded Supabase client | Compiles/lints; live connection used by every auth call. |
| Dependency health | `npx expo-doctor` → 20/20 checks passed at install time; `npm ls` versions confirmed. |
| Core schema/RLS migration | **Applied** to the live project with `db push`; `GET /rest/v1/colleges` → 200 with the DSCE row. |
| Supabase project / keys / auth | **Live.** URL + anon key in git-ignored `.env.local`; no service-role key anywhere in the app. |
| Real sign-up + Resend email | Observed: `1ds24cs143@dsce.edu.in` reached the confirmation screen; Resend accepted the send. |
| Email confirmation → VERIFIED | REST: `email_confirmed_at = 2026-11-29T05:41:24Z`; profile read returned `VERIFICATION_STATUS = VERIFIED`. |
| Login → dashboard | Observed on device after confirmation. |
| Session persistence | Force-stop + relaunch went straight to the dashboard. |
| Sign-out | Profile → Sign out → confirm → Welcome; session cleared. |
| 60s resend cooldown | Confirmation screen showed "Resend in 55s" and a disabled button. |
| Pending-verification screen | **Not exercised with a real session**; gate logic compiles and is applied in two places. |
| Offer/Looking wizards | **Not built** — Batch C. |
| Keyboard at 360dp / detail at 360dp | **Not tested.** |
| Listing not-found state | **Not tested.** |
| Password eye toggle / chip selection | **Not individually exercised.** |
| Very large font scaling / landscape | **Not tested** (app is portrait). |
| iOS | **Not tested** (requires macOS/cloud). |
| Push notifications | **Not implemented** (needs a dev build). |

## Appendix B — Gotchas that cost time

Phase 1:

- Expo SDK 58 needs `@expo/vector-icons` installed explicitly.
- `StatusBar` from `expo-status-bar` no longer accepts `backgroundColor`.
- RN 0.88 removed the `StyleSheet.absoluteFillObject` type; write the edges out.
- `TextInput` refs should use `ComponentRef<typeof TextInput>`.
- React Compiler's lint rules reject `useRef(...).current` during render.
- Android `KeyboardAvoidingView` needs `behavior="height"` when the window does not
  resize for the IME.
- ESLint needs the TypeScript import resolver for this project.
- The `.expo/` folder and `expo-env.d.ts` are generated; do not hand-edit them.

Phase 2 Batch A:

- **Metro's manifest advertises `127.0.0.1`**, which the emulator cannot reach.
  Launch Expo Go with the LAN address: `exp://192.168.29.179:8081` (get the current
  IP with `Get-NetIPAddress -AddressFamily IPv4`; the last octet may change).
- **Blind `adb shell input tap` is unreliable.** Always dump the hierarchy first
  (`adb shell uiautomator dump`), pull `/sdcard/ui.xml`, and tap real `bounds`
  centres. Screens may not be where the previous tap left them.
- **Do not trust `adb exec-out screencap > file` in PowerShell**; redirect through
  `cmd /c` or the file can be empty/truncated.
- **The emulator can die silently.** If taps do nothing, run `adb devices`; if the
  device is gone, cold-boot with `-no-snapshot-load`.
- **Changing `wm density` restarts Expo Go** and forces a fresh bundle download.
  Wait ~30s before judging the screen, and reset with `wm density reset`.
- `Tabs` from Expo Router here does not support `initialRouteName`; rely on route
  ordering / the index redirect instead.
- Long route names truncate narrow cards; allow 2 lines for origin/destination.

Phase 2 Batch B:

- **Do not put `find-ride/results.tsx` beside `find-ride.tsx`** — Expo Router treats
  the file and directory as a conflict. Use `src/app/search-results.tsx`.
- **Use `wm size`, not `wm density`, for a quiet 360dp relayout.** `wm density`
  restarts Expo Go and forces a bundle re-download; `wm size` relaid out in place.
- Group/section headings can truncate at 360dp even when the card body wraps; set
  `numberOfLines={2}` for multi-word headings.
- **System UI ANR dialogs can swallow taps.** If `input tap` does nothing, broadcast
  `android.intent.action.CLOSE_SYSTEM_DIALOGS`, then use key events or cold boot.
- Verify each detail CTA’s preview notice; they are intentionally non-functional.

Phase 3 (live auth):

- **`EXPO_PUBLIC_*` values are inlined into the client bundle.** Only the Supabase
  anon/publishable key belongs there; never the service-role key.
- Supabase in React Native needs AsyncStorage for session persistence and
  `react-native-url-polyfill/auto`; both are installed. `detectSessionInUrl` is
  `false` because Expo Go cannot process the auth URL.
- **Expo Go cannot open `zoomies://`**, so email confirmation is a web link plus a
  manual return to the app. Do not promise deep-link return until a dev build
  exists (Step 7).
- The confirmation link uses the Supabase **Site URL** for its redirect. The owner
  is setting it to `https://lilratstudios.in/`; `zoomies://**` stays in Redirect
  URLs for the future dev build.
- **Screenshot pixels are not device pixels.** The 1080×2400 screen renders to a
  ~900×2000 image; always tap centres from `uiautomator dump` bounds, never from
  eyeballed screenshot coordinates.
- The sign-up form's field bounds move when the keyboard opens/closes and when a
  validation message appears. Fill one field, hide the keyboard (`keyevent 4`),
  re-dump, then tap the next field.
- `adb shell input text` treats `%s` as a space; `@` and `.` work fine. Password
  fields dump as replacement characters — that is normal, not a bug.
- **qemu dies under host memory pressure** (roughly under ~2.5 GB free). Check
  `FreePhysicalMemory`, restart with `-memory 1536`, and expect to redo the last
  tap sequence.
- Resend errors to map: "already confirmed", "user not found", "error sending
  confirmation email"/SMTP, "database error saving new user", "signups not
  allowed", and rate limits. The cooldown timestamp is recorded **before** the
  network call on purpose.
