# The screen

What a widget gets on the Charm, measured on the device with [`examples/probe.html`](../examples/probe.html).


![The Charm's screen: a 233 px screen, Muse's 225 px widget box, and where content stays clear of the notch and corners](../gallery/screen.png)

| | |
|---|---|
| **Screen** | 233 × 233 CSS px at a pixel ratio of 2 (a 466 px panel) |
| **Widget** | 225 × 225, 4 px in from each edge. It scrolls inside that box. |
| **Ring** | Muse draws the 4 px round the box. No widget can paint there. |
| **Corners** | The screen is a superellipse with exponent 4.5. A field takes that outline on the Charm by itself, so it fills the screen to its edge. `examples/calibrate.html` checks it on your Charm. |
| **Phone app** | The same widget gets 349 px |
| **Notch** | 55 px wide, 23.5 px deep, top centre |
| **Page** | On the Charm, Muse pads the page 8 px top and bottom. The kit takes it off, so a field fits its box. `examples/fit.html` shows the heights on your Charm. |
| **Clear space** | 22 px at the top, 19 px at the sides and bottom. The kit adds it on the Charm by itself. |
| **Touch** | Every target at least 44 px tall. One main action, pinned at the bottom. |
| **Type** | 30 for an amount, 18 for a title, 15 for body text, 13 for a cue |

## The reference layout

Muse built a 25 minute focus timer on a Charm from the kit alone, and it is the layout every full-screen widget follows. `examples/timer.html` is that widget. Measured in the emulator, in CSS px inside the 225 px box (2026-12-08):

![The focus timer: ready, running and reset](../gallery/timer.png)

| Part | Kit class | Top | Height | Width | Type |
|---|---|---|---|---|---|
| Field | `ck-field ck-ember` | 0 | 225 | 225 | padding 22 top, 19 sides and bottom, 25% corners |
| Content | `ck-fill` | 22 | 130 | 187 | gap 6 |
| Eyebrow | `ck-eyebrow` | 31 | 16 | fits | 12 px, weight 600, tracking 1.44 px, capitals |
| Big number | `ck-display` | 53 | 56 | fits | 56 px, weight 700, tracking -1.68 px |
| Status | `ck-status` | 115 | 20 | fits | 15 px, weight 600, a status mark first |
| Progress | `ck-progress` | 140 | 3 | 187 | |
| Button row | `ck-bar` | 160 | 46 | 187 | |
| Button | `ck-btn ck-wide` | 162 | 44 | 187 | 16 px, weight 600, a full pill |

So a full-screen widget has one eyebrow naming what it is, one big value, one line of status, an optional progress line, and one wide button at the bottom. The button changes its words with the state (Start, Pause, Resume, Start again) rather than a second button appearing. Measure again with the emulator when the kit changes, and update this table.
