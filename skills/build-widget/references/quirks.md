# Quirks we measured

Seen on a real Charm and a Pixel 9 running the Muse app, December 2026. Add a line when you find a new one, with what you saw and how you got around it.

| What happens | Way around it |
|---|---|
| Muse's chat renders `$...$` as math and breaks the widget's code. | `charm-kit build` escapes `$` in HTML text. Write `'$'` in scripts. |
| A white plate behind a product photo disappears. | Put photos on `--ck-tile`. |
| A photo that a script adds (`innerHTML` with `<img>`, `createElement('img')`) shows as a broken image, while the same photo written in the markup shows fine. Seen in a shopping widget's product list. | Write every `<img>` in the markup. `check` refuses the script version. |
| Some retailer image URLs show as broken in the widget. | Use the image's CDN URL, not the product page's, and check it with `charm-kit check`. |
| `navigator.vibrate` returns `true` but nothing vibrates. | Treat haptics as a bonus; always show the change on screen. |
| Muse's `--hatch-widget-border` is nearly black, so borders vanish. | Use `--ck-line`. |
| Typing a widget into Muse's chat through a keyboard corrupts it: autocorrect and capitals. | Attach `widget.txt` itself to the Muse message. |
| Muse cannot change a widget already in the chat. Widgets stack. | One widget per turn, seeded with state (`docs/state.md`). |
| The Charm only lights up for messages Muse sends on its own, such as a scheduled message. A reply to the user doesn't wake it. | To be told when something is ready, ask Muse to message you when it is. |
| Android's WebView repaints a light widget darker unless the widget says it draws its own dark look: a yellow field turned olive and its dark text light (Pixel 9, 2026-12-07). | `kit.css` sets `:root{color-scheme:dark}`. Keep it in any CSS that replaces the kit's. |
| In the phone app a widget is a rounded card 349 px wide; a field fills it edge to edge. CSS animation runs, `setTimeout` keeps a timer counting, and a tap saves state at once (Pixel 9, 2026-12-07). | Nothing to do; `ck.tick` and fields work as designed. |
| On the Charm a tap in a widget registers and redraws it (10 of 10 taps counted by `examples/probe.html`), but `ck.set` saves nothing back to Muse: close the widget and open it again, and it starts from its saved state with the Charm's taps gone. The same taps on the phone are saved (10 of 10). Charm and Pixel 9, 2026-12-07, one run each. | Treat anything tapped on the Charm as lasting only while the widget is open. A choice that has to last goes through Muse: an options row under the widget, or the person saying it. |
| The Charm shows one Muse thread at a time and keeps it across calls and days. Left on a side chat, it showed none of nine widgets sent to the main chat, all of which rendered in the phone app; its voice calls went to that side chat (15 turns, Dec 10 to 11), where before they went to the main chat (139 turns, Dec 7 to 9). The phone app doesn't show which thread the Charm has open (Charm and Pixel 9, 2026-12-11). | Pan left on the Charm to its THREADS screen and open the thread the widget went to, or send the widget into the thread the Charm shows. |
| Each kind of message has its own thread. A share from `charm-kit phone show` or `phone say` landed in the main chat three times out of three, once with the phone open on a side chat. A tap on an option row on the Charm landed in the side chat the Charm had open. A reminder set from a side chat arrived there at its time, and the Charm, open on that side chat, neither lit up nor buzzed (Charm and Pixel 9, 2026-12-11). | Test `phone show` with the Charm on the main chat. Keep a widget's later turns in its own thread. Don't count on a reminder to wake the Charm. |
