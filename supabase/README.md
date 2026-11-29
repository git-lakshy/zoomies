# Supabase — Zoomies backend

**Status: live.** Project `wvcocqtfwdsljxclutjd` exists; `migrations/0001_core_schema.sql`
and `seed.sql` are applied. Auth is verified end-to-end: sign-up, Resend
confirmation email, the `UNVERIFIED → VERIFIED` trigger, login, session persistence
and sign-out. The anon/publishable key lives only in git-ignored `.env.local`; the
service-role key is never used in the app.

**Applied configuration**

- Custom SMTP: Resend, sending domain `auth.lilratstudios.in`, sender
  `noreply@auth.lilratstudios.in`.
- "Confirm email" is **ON** and must stay ON.
- Site URL: being changed by the owner to `https://lilratstudios.in/`.
  `zoomies://**` stays in Redirect URLs for a future dev build.
- College seed: Dayananda Sagar College of Engineering, `dsce.edu.in`, `ACTIVE`.

## Files

| File                                  | Purpose                                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `migrations/0001_core_schema.sql`     | Colleges, profiles, OFFER/LOOKING listings, join requests, ride-member seat ledger, RLS, auth triggers. |
| `migrations/0002_board_schema.sql`    | Blocks, reports, interest, comments, conversations, messages, notifications, student cards.             |
| `migrations/0003_board_functions.sql` | Search, browse, publish, join, seat allocation, inbox.                                                  |
| `seed.sql`                            | DSCE college row.                                                                                       |
| `seed.dev.sql`                        | Local students, listings, requests and chats. Not for the hosted project.                               |

## Applying changes

The first migration is already applied on the hosted project. **Do not re-run it, and do not `db push` from this checkout.** Local work uses:

```bash
supabase start
supabase db reset
npm run seed:dev
```

`db reset` loads `seed.sql` only. `seed.dev.sql` is local and runs through `npm run seed:dev`, which sets a session flag the file requires. Do not add it back to `sql_paths`, and do not use `--include-seed` against the hosted project.

Hosted schema changes are a separate step the owner runs. New files belong in `migrations/`. The older hosted command, kept for that machine, is:

```powershell
# Run from C:\dev\zoomies
npx supabase login
npx supabase link --project-ref wvcocqtfwdsljxclutjd
npx supabase db push
```

Never edit an applied migration; add a new one instead. Changing Auth or SMTP
settings needs the owner's approval.

## Configuration

Copy `.env.example` to `.env.local` and fill in the two public values:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

`src/lib/supabase.ts` returns `null` from `getSupabaseClient()` while either value
is missing, so the app still runs in demo mode. `requireSupabaseClient()` throws a
clear configuration error for auth calls that cannot run offline.

## Security rules already encoded

- RLS is enabled on every table; there are no permissive fallback policies.
- A student can read their own `profiles` row. Other students are read through `student_cards`, which hides email and honours course/year privacy and blocks.
- Listings, join approvals and seat changes go through the functions in `0003_board_functions.sql`.
- Join requests are readable only by the requester or the host.
- The client can cancel its own pending request. Approvals use `respond_to_request`, which locks the listing and recomputes seats from `ride_members`.
- `ride_members` is the authoritative seat ledger and has **no client write
  policy**.
- Auth triggers set `verification_status`; the client cannot change identity or
  verification fields on its profile.
- The service-role key must never be placed in an `EXPO_PUBLIC_*` variable.

## Decisions confirmed by the owner

- **Browsing is verified-only.** Unverified users can see their own profile, but
  cannot read listings or other students' profiles.
- **Listings may be edited after requests arrive.** The creator update policy stays;
  seat/status locking and concurrency rules belong to Phase 4 RPCs.
- **Text locations are enough for the MVP.** Latitude/longitude columns remain
  nullable for a later map feature.
- **DSCE only for now.** Active college rows are publicly readable so sign-up can
  resolve the college from the email domain before login. No multi-college picker
  is needed yet.

## Still to decide with the owner

- Whether listings can change `listing_type`/`transport_type` after requests (the
  current update policy allows it; Phase 4 should lock anything that would break
  existing requests).
- Seat-allocation RPC design and the listing status transition matrix (Phase 4).
