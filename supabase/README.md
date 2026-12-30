# Supabase

`migrations/0001_initial.sql` creates the tables, functions, RLS, grants, triggers, and the realtime publication for messages and notifications. `pg_trgm` and `unaccent` live in the `extensions` schema. It also inserts the DSCE college row (`dsce.edu.in`) and the campus places list.

`migrations/0002_reactions_and_push.sql` adds chat reactions, the phones to alert, and a trigger that hands each notification to Expo through `pg_net`.

`seed.sql` inserts the same college row for a local reset. `seed.dev.sql` is invented local students and rides. It is not part of `db push`.

## New project

1. Create an empty Supabase project.
2. From this repo:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

3. In Authentication:
   - Turn on email confirmation.
   - Set the site URL.
   - Add `zoomies://**` to the redirect URLs.
   - Set the custom SMTP server for confirmation mail.
4. Put the project URL and the anon key in `.env.local`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

The service-role key stays out of the app and out of any `EXPO_PUBLIC_*` variable.

## Local

```bash
supabase start
npm run seed:dev
npm run test:db
```

`supabase start` prints the local API URL (`http://127.0.0.1:54321`) and anon key. `db reset` runs the migration and `seed.sql`. `npm run seed:dev` loads `seed.dev.sql` and refuses any URL that is not localhost. Local accounts use the password `campus-ride` on `@students.zoomies.test`.

## Access

- RLS is on for every table.
- A student reads their own profile. Other students are read through `student_cards`, which hides email.
- Listings, requests, and seats go through the SQL functions. `ride_members` has no client write policy.
- Auth triggers set verification. The client cannot change identity or verification fields.
