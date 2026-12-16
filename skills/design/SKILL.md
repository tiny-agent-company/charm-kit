---
name: design
description: Sizes, colors, type, touch, motion and marks for the Charm screen. Load before choosing any of them, or before adding a component to the kit.
---

# design

## The screen

- 233 by 233 CSS px at a pixel ratio of 2, a 466 px panel, read on the device with `examples/probe.html` (2026-12-07). Muse gives a widget 225 by 225 of it, 4 px in from each edge, and the widget scrolls inside that box. The phone app gives the same widget 349 px. The screen is a superellipse: exponent 4.5, drawn as `corner-shape: superellipse(2.17)` at a 50% radius, or a 25% round radius. The camera notch cuts into the top centre, 55 px wide and 23.5 px deep, and the corners curve in about 19 px. The kit keeps content clear of both on its own: `kit.css` adds 22 px at the top and 19 px at the sides and bottom when the widget is 260 px wide or less, which is only ever the Charm. That leaves about 187 by 184 px for content. Keep text out of the corners.
- Lay a full-screen widget out like `examples/timer.html`, the focus timer Muse built on a Charm: an eyebrow, one big value, one status line, an optional progress line, and one wide button whose words change with the state. `docs/screen.md`, "The reference layout", has its measurements.
- Muse shows the widget inside its chat, so the widget gets a little less than the full width. In the Muse phone app the same widget gets about 350 px.
- Keep everything 14 px or more from the left and right edges so nothing sits under the corner's curve.
- On the Charm the kit adds 24 px below a widget's last line, so a line at the bottom of a scrolled widget clears the bottom corners. Don't take it back with your own padding.
- A box that runs edge to edge, such as a card holding a list, takes `ck-edge`. On the Charm the kit moves its first and last lines 19 px in from the sides, where the corners curve, and its first line 22 px down, below the notch; in the phone app it changes nothing.
- The widget's height follows its content. Aim for one screen, about 280 px tall. Nothing should need scrolling to find the main action.

## Measure a screen

The numbers above came from a photo. `examples/probe.html` reads them from the device that draws it: the screen and widget size, pixel ratio, safe area, dark mode, touch, the WebView's version, which sensors exist, and whether taps register. Its ruler is numbered in CSS px from the widget's left edge, so a photo of the screen shows where the corners cut in.

1. `charm-kit build examples/probe.html > probe.txt` and hand it to Muse ([deliver-to-muse](../deliver-to-muse/SKILL.md)).
2. On each screen, the phone and the Charm, tap the button ten times. Ten taps should read 10 touches and 10 taps; a lower count means taps get lost.
3. Ask Muse: "What is the widget's state?" Each screen saves its readings under its own name (`width x height @ ratio`), so the answer holds every screen.
4. Change the numbers in this skill to the measured ones, and say what they were measured on and how many times.

## Color

The Charm's screen is OLED and Muse's chat is dark, so black is the canvas. Use the kit's variables; each one reads Muse's theme first and falls back to the dark values we measured.

| Kit variable | Muse variable | Dark value | For |
|---|---|---|---|
| `--ck-text` | `--hatch-widget-text` | `#f5f5f5` | words |
| `--ck-muted` | `--hatch-widget-muted` | white at 60% | secondary words |
| `--ck-surface` | `--hatch-widget-surface` | `#1f1f1f` | rows, panels |
| `--ck-tile` | `--hatch-widget-surface-muted` | `#050505` | image tiles |
| `--ck-line` | derived from text at 15% | | borders; Muse's own border is invisible on black |
| `--ck-accent` | `--hatch-widget-accent` | `#0074e8` | the one main action, progress, checks |
| `--ck-on-accent` | `--hatch-widget-on-accent` | `#fff` | words on the accent |

Product photos often have a white background. Don't add a white plate behind them: Muse drops it (measured). Let the photo sit on `--ck-tile`.

## Looks

On the Charm every widget wears one of the kit's looks: ink, or a color field. A list of products with pictures is the one exception: the pictures carry the color.

### Ink

`class="ck ck-field ck-ink"`. True black, with every piece edged in ink and set on a hard shadow plate, and one orange signal (`--ck-signal`). The clock and weather faces wear it. Over ink:

- `ck-display` turns heavy, edged in ink, on an orange plate. It is the signal: nothing else on the screen is orange.
- `ck-sticker` is a word on paper, edged in ink, on a plate, a little askew: a label, a high and low, a "feels like".
- `ck-piece` edges a shape in ink, and `ck-plated` sets its group on a plate. Draw a sun, a cloud or a block with them.
- `ck-pop` on a piece and `ck.pop(el)` on a tap make it spring: it grows past its size, settles back, and buzzes once.

`ck.skyArt(kind)` draws an inked sky, a sun, a moon, clouds, rain, snow or a bolt, from the kind `ck.weather` reads in the source's words.

Use the kit's variables for ink colors (`--ck-ink`, `--ck-paper`, `--ck-plate`, `--ck-signal`), never a hard-coded black or white.

### Color fields

A field puts color behind the whole widget: `class="ck ck-field ck-sea"`, picked by its subject: a timer on ember, weather on sea or dusk, a network or a night view on night, a done list on moss.

| Field | Mood | Good for |
|---|---|---|
| `ck-sea` | calm, cool | weather, breathing, travel |
| `ck-moss` | growth | health, progress, savings |
| `ck-ember` | energy, urgency | focus, a deadline, a live event |
| `ck-night` | quiet | sleep, late hours, a clock |
| `ck-dusk` | an agent at work | steps, questions, plans |
| `ck-sun` | bright, light; its text is dark | a good-news moment |

On the Charm a field fills the whole screen, edge to edge and behind the camera notch, as the device's own screens do; the kit keeps its content 40 px below the top and 24 px from the curved sides. In the phone app it is a rounded card in the chat. `preview`, `shot` and `gallery` draw both.

Over a field the kit swaps the tokens: words go white (dark on sun), rows and keys turn to frosted glass, and the main button turns white with the field's ink. Use the same components; don't hand-pick colors on top. Fill the field with one idea: `ck-fill` centers it, `ck-eyebrow` labels it, `ck-display` (56 px) carries the number.

Motion on a field is slow and ambient: `ck-drift` turns the glow once in 28 s, `ck-breathe` swells it every 8 s. Both stop under `prefers-reduced-motion`. Never animate text, and never more than one motion per widget.

## Type

The chat's own font, in four sizes and nothing else:

| Class | Size | For |
|---|---|---|
| `ck-title` | 18 px, 600 | a product name, two lines at most |
| `ck-amount` | 30 px, 700 | the one number that matters, such as a total |
| body | 15 px | rows, store names, prices |
| `ck-cue` | 13 px | hints, counts, "Preview only" |

On a field only: `ck-display` (56 px, 700) for the one big value, and `ck-eyebrow` (12 px caps) to name it.

## Touch

- Every tap target is at least 44 px tall.
- One main action per screen, in the accent color, at the bottom.
- A swipe moves through a list. A tap acts.

## Voice first

The user mostly talks to Muse. The screen confirms what they hear and gives a thumb a shortcut.

- Don't print what Muse is saying. Show the thing: the product, the total, the word to say.
- Don't print the voice commands on every screen. Show a cue only where the user can't guess it.

## Motion and haptics

- Motion is short: 150 to 300 ms. `prefers-reduced-motion` turns it off; the kit does this for its own components.
- A list can move by itself (`ck.carousel` with `auto`), but it stops as soon as the user touches it, and it stops at the last item.
- The Charm plays vibrations; the phone app's widget iframe plays none. Never make a vibration the only feedback.
- `ck.buzz(pattern)` plays a length in ms or an on/off list. Build the list from math or music rather than by hand:
  - `ck.wave(f, ms, frame)` shapes a buzz with a curve: `f(t)` is the strength from 0 to 1 as `t` runs from 0 to 1. The motor is only on or off, so each 40 ms frame runs it for that share of the frame. `Math.sin(Math.PI * t)` swells and fades, `1 - t` fades out, `t * t` rises, `.5 + .5 * Math.sin(6 * Math.PI * t)` pulses three times.
  - `ck.rhythm(notes, bpm)` writes one as music: `w h q e s` for whole to sixteenth notes, a dot adds half, `r` before a note makes it a rest. `'e q rh'` at 90 is a heartbeat.
  - Lists join with `concat`, so a swell then a knock is `ck.wave(...).concat(ck.rhythm('s s'))`.
  - `examples/haptics.html` plays six on the Charm.
- A control you turn or step through feels with `ck.feel(kind)`, never a hand-picked buzz: `tick` for each step, `mark` at a landmark such as now or midnight, `stop` once at an end the control will not pass, `settle` when it comes to rest, `home` when it lands back where it started. Ticks come at most once every 40 ms, so a fast turn skips ticks rather than humming. No buzz on touch-down: the first tick comes when the control moves.
- A value you turn through, such as an hour ahead, a minute or a card, takes `ck.dial(el, opts)`: it reads the finger, ticks each step with `ck.feel`, stops at the ends and draws the ring, so the widget only says what a step means. `examples/dial.html` sets minutes; `examples/weather-sky.html` turns through the forecast. Give it `zone` (a width in px) when the middle of the face has its own swipe.
- Chrome plays a vibration only after the widget has had a tap, so a turn before any tap is silent. `examples/haptic-probe.html` shows what a device does.

## Adding a component

1. Add its row to the codebook in [show](../show/SKILL.md) first.
2. Its CSS goes in `kit/kit.css` under a `ck-` class, its JS, if any, in `kit/kit.js` as one `ck.` function.
3. It reads only the kit's variables, works from 240 px to 360 px wide, and keeps every tap target 44 px tall.
4. It draws from state, with no motion when seeded.
5. It appears in `examples/components.html` and on a board in `lib/gallery.mjs`. Run `charm-kit gallery` and look at the boards before you call it done, and commit the new PNGs with the change.
