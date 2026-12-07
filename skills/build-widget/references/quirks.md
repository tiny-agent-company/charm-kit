# Quirks we measured

Seen on a real Charm and a Pixel 9 running the Muse app, December 2026. Add a line when you find a new one, with what you saw and how you got around it.

| What happens | Way around it |
|---|---|
| Muse's chat renders `$...$` as math and breaks the widget's code. | `charm-kit build` escapes `$` in HTML text. Write `'$'` in scripts. |
| A white plate behind a product photo disappears. | Put photos on `--ck-tile`. |
| Some retailer image URLs show as broken in the widget. | Use the image's CDN URL, not the product page's, and check it with `charm-kit check`. |
| `navigator.vibrate` returns `true` but nothing vibrates. | Treat haptics as a bonus; always show the change on screen. |
| Muse's `--hatch-widget-border` is nearly black, so borders vanish. | Use `--ck-line`. |
| Typing a widget into Muse's chat through a keyboard corrupts it: autocorrect and capitals. | Hand Muse a file, or paste the built line. |
| Muse cannot change a widget already in the chat. Widgets stack. | One widget per turn, seeded with state (`docs/state.md`). |
| The Charm only lights up for messages Muse sends on its own, such as a scheduled message. A reply to the user doesn't wake it. | To be told when something is ready, ask Muse to message you when it is. |
