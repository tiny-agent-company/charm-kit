---
name: design
description: Sizes, colors, type, touch, motion and marks for the Charm screen. Load before choosing any of them, or before adding a component to the kit.
---

# design

## The screen

- A rounded square, about 300 by 300 CSS px, with continuous corners about a fifth of the width, like an app icon. A camera notch cuts into the top centre, about 52 px wide and 27 px deep. Muse keeps content below it, so plan on 30 px clear at the top and 14 px on the other sides: about 272 by 256 px is yours. Keep text away from the corners; a full-width tile there loses its own corners to the screen's curve.
- Muse shows the widget inside its chat, so the widget gets a little less than the full width. In the Muse phone app the same widget gets about 350 px.
- Keep everything 14 px or more from the left and right edges so nothing sits under the corner's curve.
- The widget's height follows its content. Aim for one screen, about 280 px tall. Nothing should need scrolling to find the main action.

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

## Type

The chat's own font, in four sizes and nothing else:

| Class | Size | For |
|---|---|---|
| `ck-title` | 18 px, 600 | a product name, two lines at most |
| `ck-amount` | 30 px, 700 | the one number that matters, such as a total |
| body | 15 px | rows, store names, prices |
| `ck-cue` | 13 px | hints, counts, "Preview only" |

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
- `navigator.vibrate` plays nothing inside Muse's widget iframe (measured on Android). `ck.buzz` calls it anyway, so it works if Muse adds it later. Never make a vibration the only feedback.

## Adding a component

1. Add its row to the codebook in [show](../show/SKILL.md) first.
2. Its CSS goes in `kit/kit.css` under a `ck-` class, its JS, if any, in `kit/kit.js` as one `ck.` function.
3. It reads only the kit's variables, works from 240 px to 360 px wide, and keeps every tap target 44 px tall.
4. It draws from state, with no motion when seeded.
5. It appears in `examples/components.html` and on a board in `lib/gallery.mjs`. Run `charm-kit gallery` and look at the boards before you call it done, and commit the new PNGs with the change.
