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
- Inherit the chat's font. No web fonts.

## Images

- Stable public `https` URLs: product images on a CDN that won't expire.
- No signed or expiring links.
- Inline data URLs only for tiny icons. Never inline a real photo.

## Taps and Muse

- A button in a widget does not call a tool and does not send a message. It changes the widget's state, and nothing else.
- To make something happen, the user speaks, or taps an **options widget** Muse shows; that tap sends its text as the user's next message.
- So when a tap should act right away (add to cart, book it, pick this one), don't put that button in your widget. A button there only marks something, and the person then has to tell Muse they tapped it. Have the agent show an options widget under yours instead, one choice per action, worded the way the person would say it ("Add the paper filters, $7.50"). Keep buttons in the widget for choices that stay on screen, such as a size or a quantity.
- Muse can create a widget and read its state. It cannot write the state of a widget already in the chat. So each turn Muse renders a **new** widget, seeded with the state it read (`docs/state.md`, "Turns").
- During a live voice call on the Charm, a widget may not show at all. The words Muse says carry everything that matters. The widget supports them.

## Time

There is no network, but the device has a clock. `ck.now()` is the time; a seed with `at` (an ISO time) freezes it, so a preview, a test or a gallery frame shows the same moment every time. `ck.tick(fn, ms)` calls `fn(now)` on every whole step of the clock, pauses while the widget is off screen, and returns `stop()`. Time zones work offline through `Intl.DateTimeFormat`. Save an end time, never a count, so a reload or a new turn keeps counting (see `examples/timer.html`).
