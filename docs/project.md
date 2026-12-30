# Zoomies, the project

Zoomies is a mobile app for students of one college who are going the same way. You post the seats you have, or say you need one, and settle the rest in the ride's chat. It does not run rides or handle money.

|              |                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| **When**     | November and December 2026                                                                                    |
| **For**      | Mobile App Development lab, DSCE                                                                              |
| **Platform** | Android, built with Expo. iOS shares the code but has not been tested                                         |
| **Built on** | React Native, Expo Router, TypeScript, Reanimated, Supabase (Postgres)                                        |
| **People**   | Pragya Bansal wrote the first app. Lakshy Choudhary built it out: the database, the features and the redesign |

## The problem

A cab from campus to the airport is expensive alone and cheap with three others. Those three others usually exist, but finding them means scrolling through group chats where the time, the price and the free seats are in five different messages.

## The idea

A rider asks one thing first: when? So the app draws time as a sky. A 6 AM ride is peach, noon is blue, 6 PM is orange and night is navy. The colour is on every card, on the ride page and under your thumb when you pick a time, so you can scan the board before you read it.

![Home at four hours of the day](media/02-the-hour-is-the-colour.jpg)

## What it does

- **Board and search.** Every post in the college, filtered by day, time, seats and price. A misspelt place still matches.
- **Posting.** Four short steps. You pick the hour by dragging the road.
- **Seat requests.** Riders pick how many seats on a drawing of the car. The host says yes or no.
- **Chat.** One per ride, live, with reactions, quick replies and typing.
- **Safety.** College email only, with report and block on every profile, ride and chat.
- **Alerts.** Requests, answers and messages, plus a reminder 30 minutes before you leave.
- **Sample campus.** Signed out, every screen works on sample rides, so anyone can try it.

## The hard parts

**Two people asking for the last seat.** The app never writes a seat count. A Postgres function locks the ride, counts the confirmed riders and only then says yes, so a ride cannot be oversold.

**Who can see what.** The app talks to the database directly, so the database has to be the guard. Every table has row-level security. Other students are read through a view that leaves out their email.

**Typos in place names.** Places have aliases, and the search compares words by similarity as well as by exact match, so "airprot" finds the airport.

**Motion on a cheap phone.** The street is a handful of flat images moved with transforms on the UI thread. Nothing is redrawn, and when the cab is parked no frames run.

**A crash that only phones had.** The first Android build closed on launch although every browser check passed. A callback inside an animation worklet was being compiled into a function the UI thread cannot call. The fix was one line. The lesson was to test the real build on Android before calling it done.

## How it is tested

- Type check, lint and 48 unit tests, on every pull request.
- 107 checks run against a real Postgres as signed-in students: who can read what, seat counting, blocking.
- The final APK was run on an Android 14 emulator.

## Size

27 screens, 17 database tables, two migrations.

## Not done yet

- Push alerts while the app is closed need a Firebase project.
- iOS has not been run.
- The terms have not had a legal review.
