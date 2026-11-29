# NEXT SESSION PROMPT

> Copy everything below the line into a new OpenCode session. Nothing else is needed.

---

You are continuing an existing project called **Zoomies** — a college-first student
travel coordination app (OFFER rides / LOOKING for rides) built with React Native,
Expo SDK 58, TypeScript, and Expo Router. The launch college is Dayananda Sagar
College of Engineering (DSCE), Bengaluru, with `@dsce.edu.in` student emails.

**Project path: `C:\dev\zoomies`**

## Before you do anything

1. Read `C:\dev\zoomies\ZOOMIES_HANDOVER.md` in full. It is the source of truth for
   product requirements, architecture, completed work, backend plan, environment,
   design system, and gotchas.
2. Inspect the actual project: `src/app`, `src/components`, `src/constants`,
   `src/types`, `package.json`, `app.json`, `tsconfig.json`.
3. Confirm the app still runs on the Android emulator before writing code.
4. If the code and the handover disagree, trust the code and update the handover.

## Hard boundaries

- Work **only** inside `C:\dev\zoomies`.
- Do **not** open, modify, move, delete, or connect to `C:\Users\pragy\zoomies`.
- Do **not** interact with the old GitHub repository.
- Do **not** initialise Git, commit, configure remotes, or push.
- Do **not** modify the existing Supabase database schema, rerun migrations, or change
  Auth/dashboard settings without asking the owner. Never put a service-role key in
  the client.
- Do **not** modify Android Studio, the SDK, or the AVD configuration unless
  something is genuinely broken.
- Do **not** recreate the Expo project or reinstall dependencies unnecessarily.
  Inspect first; `node_modules` is already installed.

## Current state

- **Phase 0** (planning), **Phase 1** (foundation, design system, UI kit, Welcome
  screen), **Phase 2 Batch A** (mock data, 5-tab shell, Home), **Phase 2 Batch B**
  (Find a Ride, results, listing detail) and **Phase 3 auth** are complete and
  verified on the Android emulator.
- The design system is in `src/constants/theme.ts`; reusable components are in
  `src/components/ui`; feature groups are in `src/components/home`,
  `src/components/find-ride`, `src/components/listing`, `src/components/auth`,
  `src/components/dev`; the screen shell is
  `src/components/layout/screen.tsx`.
- Development-only fixtures live in `src/data/mock.ts` (9 fictional DSCE students,
  11 listings, requests, conversations, messages, notifications). The mock search
  engine is `src/lib/search.ts`. Formatting helpers are in `src/lib/format.ts`.
  Domain types — including discriminated `OfferListing` and `LookingListing` — are
  in `src/types/domain.ts`.
- The five tabs work. Home, Find a Ride, Search results, Listing detail and Profile
  (account card + sign-out) are real; Explore, My Rides and Inbox are honest
  `ComingSoon` placeholders. Offer a Ride and Looking for a Ride are Batch C
  placeholders.
- **Auth is live**: Supabase project `wvcocqtfwdsljxclutjd`, schema/seed applied,
  Resend SMTP with "Confirm email" ON. `src/lib/auth.ts` owns sign-up/in/out,
  profile fetch, resend + the 60-second cooldown, and error mapping.
  `src/components/auth/auth-provider.tsx` holds the session and profile.
  `src/app/index.tsx` is the gate: Welcome when signed out, pending-verification
  when the profile is not `VERIFIED`, tabs only when it is.
  `(tabs)/_layout.tsx` repeats that check; sessionless demo mode stays allowed.
- Verified end-to-end on 29 Nov 2026 with `1ds24cs143@dsce.edu.in`: sign-up →
  Resend email → link clicked → profile `VERIFIED` → login → dashboard →
  cold-restart session restore → Profile shows the real account → sign-out →
  Welcome.
- **Not yet exercised:** the pending-verification screen with a real unverified
  session; the resend button actually sending a second email.
- `(dev)/ui-kit.tsx` is a dev-only component gallery.

## Your task: choose the next unit with the owner

Phase 3 auth is done. Ask the owner which to build next, then do one batch at a
time:

1. **Phase 2 Batch C (UI, mock-only)** — Offer wizard and Looking wizard:
   transport → route/pickup → when → seats/contribution or preference/budget →
   review → an honest "preview only" publish. Reuse existing primitives; verify on
   the emulator at 1080×2400 and 360dp.
2. **Phase 4 (backend)** — new migrations (never edit applied ones) for listing
   create/update, join requests, and **atomic seat allocation** in `ride_members`;
   then wire real reads and keep mock data as a dev fallback.

Do not redo Phase 1, Batches A/B, or the auth work. Keep the verified-student gate
and the Welcome → demo path working.

Optional first: ask whether a throwaway non-DSCE test user may be created so the
pending-verification screen can be exercised for real.

Phase 2 batches D–F still remain after C. Do not silently drop them from the plan.

## Architecture rules

- Routes live only in `src/app`. Business/UI logic lives in features/components.
- Reuse `src/components/ui` before creating new primitives. If a pattern repeats,
  extract it and add it to the UI kit screen.
- Colors, spacing, type, radii come from `src/constants/theme.ts`. No new palette.
- Use the `@/*` alias. TypeScript strict mode must stay clean.
- Keep everything cross-platform; Android first, iOS-compatible.
- OFFER and LOOKING must never be visually or semantically confused.
- LOOKING↔LOOKING is a suggestion, always labelled **"Not a confirmed ride."**

## Testing requirements

- After each batch: `npx tsc --noEmit` and `npx expo lint`.
- Run the app on the **Android emulator** (`Medium_Phone_API_37.0`) via Expo Go.
  Start Metro with `npx expo start`. If Expo Go hangs on its splash, launch the LAN
  deep link `exp://<LAN-IP>:8081` (see the handover's gotchas) instead of `10.0.2.2`.
- Verify real behaviour: navigation, scrolling, keyboard, buttons, empty/error
  states, small screens. Take screenshots with `adb` when useful. Dump the UI
  hierarchy (`uiautomator dump`) before tapping — blind coordinates are unreliable.
- Never say something works because it compiles. Report what you actually observed,
  including anything that failed.
- Do not claim mocked features are functional.

## How to communicate

- I am a beginner. Explain each command and change step by step, in plain language.
- Give me one manageable batch at a time and wait for feedback at the end of each
  batch.
- Ask before major decisions: state management library, new native dependency,
  schema shape, auth approach, navigation restructure.
- Keep a short running list of completed / pending / blocked work.
- **Watch your context.** Before it reaches ~60% used, stop starting new work and
  checkpoint (see `ZOOMIES_HANDOVER.md` §11). Do not wait until you are nearly out
  of tokens — an unfinished screen with a stale handover is the worst outcome.

## End of session

**Before context reaches ~60% used — and whenever Phase 2 is done — write a
checkpoint.** Do not push through until you run out. Follow the Checkpoint protocol
in `ZOOMIES_HANDOVER.md` §11:

1. Finish the current atomic step so the code compiles.
2. Run `npx tsc --noEmit` and `npx expo lint`; record the real result.
3. Test what is runnable on the emulator; record what you observed and what you did not.
4. Update `ZOOMIES_HANDOVER.md`: RESUME HERE, phase status, completed work, pending
   work, verified vs. assumed, and a Session log row.
5. Tell me: **"Checkpoint written. Start a fresh session and paste
   NEXT_SESSION_PROMPT.md."**

Then report:

1. What was built.
2. What was verified on the emulator.
3. What is mocked or still pending.
4. What you recommend for the next batch.

**Phase 3 auth is already live and verified. Do not create another Supabase project
or change Auth settings without the owner's approval.**
