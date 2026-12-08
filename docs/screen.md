# The screen

What a widget gets on the Charm, measured on the device with [`examples/probe.html`](../examples/probe.html).


![The Charm's screen: a 233 px screen, Muse's 225 px widget box, and where content stays clear of the notch and corners](../gallery/screen.png)

| | |
|---|---|
| **Screen** | 233 × 233 CSS px at a pixel ratio of 2 (a 466 px panel) |
| **Widget** | 225 × 225, 4 px in from each edge. It scrolls inside that box. |
| **Ring** | Muse draws the 4 px round the box. No widget can paint there. |
| **Corners** | A field curves its corners at 28%, so the ring stays even all the way round. The kit does it on the Charm by itself. |
| **Phone app** | The same widget gets 349 px |
| **Notch** | 51 px wide, 21 px deep, top centre |
| **Clear space** | 22 px at the top, 19 px at the sides and bottom. The kit adds it on the Charm by itself. |
| **Touch** | Every target at least 44 px tall. One main action, pinned at the bottom. |
| **Type** | 30 for an amount, 18 for a title, 15 for body text, 13 for a cue |
