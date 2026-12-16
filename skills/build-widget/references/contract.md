# What Muse accepts

Muse renders an inline HTML widget: a fragment it places in an iframe inside a chat bubble. The same widget shows on the Charm and in the Muse phone app. This page lists what Muse told us and what we measured. Where a line says "measured", we saw it ourselves on a real device.

## The fragment

- A fragment only. No `<!DOCTYPE>`, `<html>`, `<head>` or `<body>`.
- Tags that work: `div`, `span`, `p`, `button`, `input`, `img`, inline `svg`, `style`, `script`, and inline text tags.
- No `<form>`. Use buttons with click handlers.
- No `sandbox://` URLs. In-page anchors are fine.
- At most 1 MB. Aim for tens of KB. The kit adds about 8 KB.
- One line, ASCII only, no `$` (measured: Muse's chat renders `$...$` as math and corrupts the widget). `charm-kit build` produces this.

## Scripts

- JavaScript runs in the iframe.
- State goes through `window.hatchWidget` only (`docs/state.md`).
- No network. `fetch` and its relatives are unsupported; Muse calls tools on the user's behalf.
- No `localStorage`, `sessionStorage` or `indexedDB`.
- Timers are fine for motion while the widget is on screen. Never use them for anything that has to last: Muse stores the widget with the chat and replays it later.

## Styles

- Inline `<style>` and `style=""` attributes.
- Flex, grid, borders, radius, transforms, transitions and animations all work.
- Use Muse's theme variables, which the kit maps to its own (`docs/design.md`). Don't hard-code white or black.
- No web fonts. Muse on Android hands the widget its sans font, but Muse on the Mac hands it none and the browser falls back to a serif, so the kit sets `system-ui` on `.ck` (seen 2026-12-07). Keep your text inside `.ck`.

## Images

- Stable public `https` URLs: product images on a CDN that won't expire.
- No signed or expiring links.
- Inline data URLs only for tiny icons. Never inline a real photo.

## Taps and Muse

- A button in a widget does not call a tool and does not send a message. It changes the widget's state, and nothing else.
- To make something happen, the person says it, by voice or in text. Muse can also show an **options row** under a widget, whose tap sends its text as the person's next message, but Muse draws that row in its own style, not the widget's, and on the Charm its large type takes the screen: a three-line label per choice, with the widget pushed above (measured on a Charm, 2026-12-07).
- So when an action should happen (add to cart, take it out, book it), make it easy to say. Number the rows the person acts on, end the widget with one line saying what to say ("Say “add” and a number."), and have the server hand the agent each number's id, so "add 2" or "the second one" picks the right row. Don't put that action's button in your widget: a button there only marks something, and the person then has to tell Muse they tapped it. Keep buttons in the widget for choices that stay on screen, such as a size or a quantity. An options row is still allowed where the person mostly uses the phone; on the Charm, prefer the spoken path.
- On the Charm, Muse shows a widget closed, as a card with an Open button and the call's `fallback_text` (seen 2026-12-07). Write `fallback_text` so the card works on its own and reads well aloud: the numbered rows in short words, prices spelled out ("11.00 dollars"), and the line saying what to say. Plain ASCII and no `$`, like the widget itself.
- `widget.create_html_file_widget` takes `path` in place of `html`, with the same `display_text`, `fallback_text` and `present_now` (Muse, 2026-12-16). Show a widget Muse built in its workspace this way, from the built file: copying a built widget into `html` by hand garbled it on 2026-12-16 and it showed black.
- `widget.create_html_widget` takes `html`, `fallback_text`, `display_text` and `present_now`, as Muse listed them on 2026-12-07; only `present_now` carries a description: "Present immediately as a standalone card. Otherwise embed the returned token in the message." The closed card on the Charm reads "HTML" whatever we tried: asking Muse to pass `display_text` "Shopping results" left it unchanged. Send a short name in `display_text` anyway, such as "Shopping results" or "Your cart", so a Muse that shows it has one.
- The Charm's screen is round-cornered with a camera notch at the top centre, and the widget's 225 px box is square. On the Charm, an edge to edge box (`ck-edge`) draws no frame of its own and its row lines stop 19 px in, so nothing square sits on the round screen. `shot` warns when the edge or the notch hides text, a line or a fill.
- Muse can create a widget and read its state. It cannot write the state of a widget already in the chat. So each turn Muse renders a **new** widget, seeded with the state it read (`docs/state.md`, "Turns").
- During a live voice call on the Charm, a widget may not show at all. The words Muse says carry everything that matters. The widget supports them.

## Time

There is no network, but the device has a clock. `ck.now()` is the time; a seed with `at` (an ISO time) freezes it, so a preview, a test or a gallery frame shows the same moment every time. `ck.tick(fn, ms)` calls `fn(now)` on every whole step of the clock, pauses while the widget is off screen, and returns `stop()`. Time zones work offline through `Intl.DateTimeFormat`. Save an end time, never a count, so a reload or a new turn keeps counting (see `examples/timer.html`).

Data from outside the device is only as fresh as the read behind it. A glance served from a store carries `ckGlance` in its seed: the state's `version`, `asOf` and `ttl` ([the glance servers plan](../../../docs/glance-servers-plan.md)). `ck.asOf(fn)` reads it and calls `fn({ at, fresh, label })`, where `label` is "As of 10:02" or, once `asOf` plus `ttl` has passed, "Old: as of 10:02". At that moment the root dims with `ck-old` and `fn` runs again. Show the label on every glance with outside data, so an old number never reads as current.
