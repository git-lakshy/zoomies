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
| textMuted     | `#6B5F54` | Meta. 5.3:1 on the paper               |
| accent        | `#C43222` | The one stamp: primary actions, unread |
| success       | `#1F7A4D` | Open seats, verified, OFFER            |
| info          | `#24557A` | LOOKING                                |
| warning       | `#8A5A12` | Pending                                |
| danger        | `#7A1F16` | Destructive actions, outline only      |

No gradients. No drop shadows on lists. A dialog may lift; a ride row may not.

## Type

Borrowed from transit boards and campus feeds: the route is a poster, the rest is a conversation, the clock is a timetable. No Inter, no geometric startup sans.

- Fraunces for display, h1, h2, and route names. Soft old-style serif, a bit wonky, like a printed hostel notice. SIL Open Font License 1.1, Undercase Type.
- Figtree for UI and body. A plain grotesque with a slight warmth, so labels do not fight the serif. SIL Open Font License 1.1, Erik Kennedy.
- IBM Plex Mono for times, fares, and seat counts. SIL Open Font License 1.1, IBM.

Loaded with expo-font. Scale, size/line height: display 44/52, h1 34/42, h2 28/36, route 22/28, routeSm 17/22, h3 20/28, body 16/24, bodySm 15/22, label 14/20, caption 12/18, meta 13/18, overline 11/16 with wide tracking. A board row uses routeSm so several rides fit on a phone.

## Spacing and shape

4pt scale. Screen padding 20. Sections breathe: home stacks with 24 between blocks, rows use 16 vertical padding and a hairline, cards pad 20. Place names sit larger than the meta line under them. Radius is 2, 4, 8, 12, and full. Buttons use 4, sheets use 8, the confirm sheet uses 12 on the top corners, and avatars use full. Touch targets stay at least 44.

## Motion

Springs, 160–240ms. A row or button presses to 0.97. List rows enter with a short fade, delayed only for the first few so a long board stays at 60fps. Interest bumps and ticks a light haptic on device. Wizard steps slide. Loading is a shimmer the shape of a row. Pull to refresh uses the stamp red. The inbox icon springs when the unread count changes. Confirmations rise as a bottom sheet. Reduce Motion turns the springs and slides off. Nothing loops except the shimmer, and that stops under Reduce Motion.

## Components

- One primary button per screen, stamp red, usually in the footer.
- Secondary actions are text or a hairline button.
- Badges are short labels, not a row of icons.
- Empty, error, and loading states are left aligned: one line of what happened, one action.
- OFFER rows use the green rail. LOOKING rows use the blue rail and the sentence "Not a confirmed ride."
- Feeds sort Hot, New, or Leaving soon. Hot is interest and replies with a time decay. Interest is not a seat.

## Copy

Say the place, the time, and the seat. Skip "seamless", "curated", "welcome back", and exclamation marks. The host decides who sits. Zoomies does not take payment.
