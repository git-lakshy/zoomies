# Zoomies design

The street outside the main gate, at the hour you leave.

Riders ask one question first: when? So the app draws time as a sky. A 6 AM ride is peach, noon is blue, 6 PM is orange, a night ride is navy. The sky is on every ride card, on the ride page, behind Home, and under your finger when you pick a time.

## What to keep

- **The sky tile.** The colour is the hour. A yellow cab is a shared cab, a white car is someone's own car, a waving student still needs a seat. It says three things before you read a word.
- **Destination and time are the loudest things on a card.** Price is next. Everything else is quiet.
- **Seats are drawn, not written.** Yellow is free, grey is gone, dashed blue is wanted.
- **The route mark.** A ring, a dotted road, a filled stop. It is on every route, and it is the logo: a Z with a start and a destination.
- **One yellow button per screen.** It is the strongest action. The rest are grey, black or plain.
- **Looking never reads like a booking.** It is a sentence about a person ("Meera needs 2 seats to"), in blue, and it says that nothing is booked.

## Colour

Tokens live in `src/constants/theme.ts`, skies in `src/lib/sky.ts`. No other file names a colour, apart from the artwork.

| Token         | Value                 | Use                                              |
| ------------- | --------------------- | ------------------------------------------------ |
| `page`        | `#F1F2F5`             | Behind everything, and boxes inside a white card |
| `card`        | `#FFFFFF`             | Things you can open                              |
| `ink`         | `#15171C`             | Text, selected chips and tabs                    |
| `taxi`        | `#FFC727`             | The main action, free seats, your messages       |
| `sign`        | `#1E4BB0`             | Someone looking, the verified tick, links        |
| `go` / `stop` | `#127545` / `#C2302A` | Confirmed / last seat, errors, cancel            |

Text is at least 4.5:1 on whatever it sits on, including all four skies.

## Type

Anek Latin, by Ek Type in Mumbai. It has a proper ₹, which most popular typefaces do not. Times and prices use tabular figures. Sentence case everywhere.

## Motion

- The cab moves while something is loading, and stops. When it is parked, no frames run.
- Layers are flat images moved with `transform` on the UI thread. Nothing is redrawn.
- Each screen has its own small loader: auto on the board, cab on rides, scooter in chats.
- A drag re-renders only the thing it changes. The time picker tells the form once it comes to rest.
- With Reduce Motion on, everything is still.

## Words

Write the way you would text a classmate. Use the place, the time and the name. An empty screen says what goes there and offers the next step. An error says what to do. Skip exclamation marks.

## Artwork

Sources are the SVG files in `assets/art/src`. Export them at 1x, 2x and 3x as PNG with a transparent background, under the same names, into `assets/art`. `cab-full`, `car-full`, `auto`, `scooter` and `bus` include their wheels. `cab` and `car` do not, because those wheels turn.
