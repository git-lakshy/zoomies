# Zoomies

Shared rides for students of one college. Post the seats you have, or say you need one, and sort out the rest in the ride chat. Zoomies does not run rides or handle money.

![Zoomies in 14 seconds: dragging the road to pick an hour, then a ride chat](docs/media/zoomies.gif)

[Watch the full video](docs/media/zoomies.mp4) (49 seconds) or [read how it was made](docs/project.md).

|                                                                 |                                                            |
| --------------------------------------------------------------- | ---------------------------------------------------------- |
| ![Home at four hours](docs/media/02-the-hour-is-the-colour.jpg) | ![Finding a ride](docs/media/03-find-a-ride.jpg)           |
| ![Asking for a seat](docs/media/04-ask-for-a-seat.jpg)          | ![Picking the hour](docs/media/05-pick-the-hour.jpg)       |
| ![Ride chat](docs/media/06-ride-chat.jpg)                       | ![A student's page](docs/media/07-know-who-is-driving.jpg) |

Built with React Native, Expo, TypeScript, Reanimated and Supabase.

## Run it

```bash
npm install
npx expo start
```

Press `a` for Android, or scan the code with Expo Go. Without any setup the app opens with sample rides, so every screen can be tried signed out. To use real accounts, copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key.

| Command             | What it does                                               |
| ------------------- | ---------------------------------------------------------- |
| `npm run typecheck` | TypeScript                                                 |
| `npm run lint`      | ESLint                                                     |
| `npm test`          | Unit tests                                                 |
| `npm run test:db`   | Security rules and seat counting, against a local database |

## What is in it

- **Home**: your next ride, requests waiting for you, and what leaves soon.
- **Board**: everyone's posts, by time, popularity or newest.
- **Search**: one question, then narrow by day, time, seats and price on the results.
- **Posting**: where, when, how many seats, then a look at the finished post.
- **Seat requests**: pick seats on the car, add a note, and the host says yes or no.
- **Chats**: one per ride, with reactions, quick replies, typing, and the pickup and price pinned on top.
- **Profiles**: rides hosted, seats shared, usual destination. Report and block are on every profile, ride and chat.
- **Alerts**: requests, answers, messages, and a reminder 30 minutes before you leave.

## Where things are

```
src/
  app/                 screens, one file per route
  components/
    ui/                buttons, fields, sheets, avatars
    scene/             the street, the vehicles, the loaders
    ride/              cards, seats, time picker, profiles
    chat/  post/  home/  auth/  alerts/  legal/
  lib/
    api.ts             picks the real backend or the signed-out preview
    live.ts            Supabase
    preview.ts         the sample campus, in memory
    pages.ts           what each screen loads
    notify.ts          system notifications and reminders
  constants/           theme, places, terms
supabase/              database, security rules, seed students
assets/art/            artwork, with the SVG sources
```

The look is explained in [docs/design.md](docs/design.md).

## Supabase

```bash
supabase link --project-ref <project-ref>
supabase db push
```

This applies both migrations. `0002` adds chat reactions and push alerts. Until it has run, the app hides reactions and everything else works.

In the project's Authentication settings, turn on email confirmation, set the site URL, add `zoomies://**` to the redirect URLs, and set up SMTP. More detail, and the local setup with seed students, is in [supabase/README.md](supabase/README.md).

## Notifications

|                                              | Expo Go | Installed build              |
| -------------------------------------------- | ------- | ---------------------------- |
| Alerts while the app is open, ride reminders | Yes     | Yes                          |
| Alerts when the app is closed                | No      | Yes, once Firebase is set up |

For alerts on Android when the app is closed: create a Firebase project, add its `google-services.json` to `app.json` under `android.googleServicesFile`, and upload the service account key with `eas credentials`. Then run migration `0002`.

## Build an APK

```bash
eas build --profile preview --platform android
```

The build reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from the EAS `preview` environment. Never put the service-role key in an `EXPO_PUBLIC_` variable.

Accounts are limited to `@dsce.edu.in`. The rule lives in the database, so another college can be added without changing the app.

## Who made it

[Pragya Bansal](https://github.com/pragya-bansal/zoomies) started Zoomies and wrote the first app. [Lakshy Choudhary](https://github.com/git-lakshy) built the database, the features and the redesign in this repository.
