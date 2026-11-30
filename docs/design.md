# Zoomies design

A college ride board with a clean contemporary mobility interface. White cards on a light page, a blue brand, and yellow for the one strongest action on a screen.

References for behaviour only: Reddit (feed, sort, replies), BlaBlaCar (a trip is a route and a seat count), Rapido and Uber (one sticky action), Splitwise (money on the right of a row), Threads (a reply under a post), Linear (hairlines, short labels), Airbnb (facts, then a footer button). None of their colours, logos, or marketing lines.

## Personality

Students talking to students. Short, specific, a little dry. "2 seats · Fri 6:30 PM" rather than "Your journey awaits". OFFER and LOOKING never share a colour or a sentence. Anything that is not a booked seat says "Not a confirmed ride."

## Colour

| Token         | Value     | Use                                      |
| ------------- | --------- | ---------------------------------------- |
| background    | `#F5F7FB` | Page                                     |
| surface       | `#FFFFFF` | Cards, sheets, inputs                    |
| border        | `#E3E7EF` | Hairlines                                |
| text          | `#13161F` | Ink, including text on yellow            |
| textSecondary | `#5F6675` | Supporting copy                          |
| accent        | `#2251E8` | Brand, primary buttons, selected tab     |
| accentPressed | `#1A3FB8` | Pressed blue                             |
| accentSoft    | `#EAF0FF` | Blue tint                                |
| yellow        | `#FFC629` | Strongest action, selected chip, Today   |
| yellowPressed | `#E0A800` | Pressed yellow                           |
| yellowInk     | `#8A6400` | Seats left, Looking, small text on white |
| yellowSoft    | `#FFF6D6` | Yellow tint                              |
| success       | `#18794A` | Open, verified                           |
| warning       | `#8A6400` | Pending                                  |
| looking       | `#0C6B66` | Looking rail                             |
| danger        | `#C42B2B` | Destructive actions and errors           |

No gradients inside the app. Cards use a 1px border and a soft shadow. Text on yellow is ink. `#E0A800` is a fill and a border, not small text on white.

## Type

Plus Jakarta Sans at 400, 500, 600, 700 and 800. SIL Open Font License 1.1, Tokotype. Screen titles are 24 to 32 and bold. Times and prices use the same font with tabular figures.

## Shape

Radius is 4, 8, 12, 16, and full. Cards and buttons use 16. Chips, the composer send button, and avatars use full. Touch targets stay at least 44.

## Motion

Press feedback is a short ease to 0.97. Lists fade in. Sheets slide up. Reduce Motion turns those off. Nothing bounces.

## Components

- One strongest action per screen, in yellow: Offer seats, Request a seat, or Post ride. Accept and Interested are blue. Interested shows a selected state.
- Other actions are a filled blue button or an outline.
- List screens use a blue bar with a white title. Cards stay white on the page background.
- Badges are short labels, not a row of icons.
- Empty, error, and loading states are left aligned: one line of what happened, one action.
- OFFER uses blue. LOOKING uses yellow ink for the label and the sentence "Not a confirmed ride."
- A ride card shows the route with a dot and a line, not an arrow on its own line.
- Feeds sort Hot, New, or Leaving soon. Hot is interest and replies with a time decay. Interest is not a seat.

## Copy

Say the place, the time, and the seat. Skip "seamless", "curated", "welcome back", and exclamation marks. The host decides who sits. Zoomies does not take payment.
