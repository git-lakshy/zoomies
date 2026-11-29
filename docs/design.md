# Zoomies design

A college ride board, not a taxi app and not a startup landing page. It should feel like the notice on the hostel door plus a timetable: warm paper, a stamp-red action, serif headlines, and dense rows you can scan between classes.

References for behaviour only: Reddit (feed, sort, replies), BlaBlaCar (a trip is a route and a seat count), Rapido and Uber (one sticky action), Splitwise (money on the right of a row), Threads (a reply under a post), Linear (hairlines, short labels), Airbnb (facts, then a footer button). None of their colours, logos, or marketing lines.

## Personality

Students talking to students. Short, specific, a little dry. "2 seats · Fri 6:30 PM" rather than "Your journey awaits". OFFER and LOOKING never share a colour or a sentence. Anything that is not a booked seat says "Not a confirmed ride."

## Colour

| Token         | Value     | Use                                    |
| ------------- | --------- | -------------------------------------- |
| background    | `#F3EEE6` | Paper                                  |
| surface       | `#FFFCF8` | Sheets, dialogs, inputs                |
| border        | `#E0D5C6` | Hairlines                              |
| text          | `#1C1612` | Ink                                    |
| textSecondary | `#5E554C` | Supporting                             |
| textMuted     | `#8A7E72` | Meta                                   |
| accent        | `#D23B2A` | The one stamp: primary actions, unread |
| success       | `#1F7A4D` | Open seats, verified, OFFER            |
| info          | `#24557A` | LOOKING                                |
| warning       | `#8A5A12` | Pending                                |
| danger        | `#7A1F16` | Destructive actions, outline only      |

No gradients. No drop shadows on lists. A dialog may lift; a ride row may not.

## Type

- Newsreader for display, h1, and h2. The wordmark and the route title.
- IBM Plex Sans for UI and body.
- IBM Plex Mono for times, fares, and seat counts.

Scale: display 40/44, h1 32/36, h2 26/32, h3 18/24, body 16/22, bodySm 14/20, label 14/18, caption 12/16, meta 13/18 (mono), overline 11/14.

## Spacing and shape

4pt scale, unchanged keys. Screen padding 20. Rows use 12 vertical padding and a hairline, not a card stack. Radius stays small: 4 on buttons, 8 on sheets, 999 only on avatars. Touch targets stay at least 44.

## Motion

Pressing a row drops opacity to 0.6. Primary actions fire a light haptic on device and do nothing on web. No bouncing, no shared-element theatre, no skeleton that exists only to look busy. Spinners are for real network waits.

## Components

- One primary button per screen, stamp red, usually in the footer.
- Secondary actions are text or a hairline button.
- Badges are short labels, not a row of icons.
- Empty, error, and loading states are left aligned: one line of what happened, one action.
- OFFER rows use the green rail. LOOKING rows use the blue rail and the sentence "Not a confirmed ride."
- Feeds sort Hot, New, or Leaving soon. Hot is interest and replies with a time decay. Interest is not a seat.

## Copy

Say the place, the time, and the seat. Skip "seamless", "curated", "welcome back", and exclamation marks. The host decides who sits. Zoomies does not take payment.
