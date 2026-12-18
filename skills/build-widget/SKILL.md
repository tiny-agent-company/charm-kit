---
name: build-widget
description: How to write a Muse widget for the Charm with Charm Kit, and what Muse accepts. Load before writing or changing any widget.
---

# build-widget

## The file

A widget is one HTML fragment in one file. Start from `examples/hello.html`:

```html
<!-- charm-kit -->
<div class="ck" id="app"></div>
<script>
var S = ck.state({ turn: 1 });
function draw(S) { /* write #app from S */ }
ck.on(draw);
</script>
```

`<!-- charm-kit -->` is replaced by the kit's CSS and JS at build. Put it first. The build only brings in the bits of the kit you use, so a small widget stays small.

## Widgets the agent fills in

If the agent writes fresh data into the widget every turn, use slots: `{{name}}` for a value, `<!-- ck-each list: what to copy -->` ... `<!-- /ck-each -->` for a repeated row, `<!-- ck-if field -->` ... `<!-- /ck-if -->` for a line that's only there sometimes. Keep sample data in `NAME.sample.json` beside the widget. `charm-kit template NAME.html` gives you what the agent copies. When the MCP server has the data itself, `charm-kit bundle NAME.html --out NAME.widget.mjs` is better: the server fills the widget and returns it, so the agent copies nothing and a change goes live on deploy (docs/mcp-servers.md, "Serve your widget from your server"). See `examples/product-list.html`.

Two things matter more here than anywhere:

- Write every `<img>` in the markup. Muse won't show a photo a script creates.
- Keep the script short and leave the rows in the markup. The agent writes the whole widget out every turn, so every byte costs.

## Test a whole flow

When a widget is one turn of a conversation, test the conversation, not just the widget. Write `NAME.flow.json`:

| Field | What it does |
|---|---|
| `widget` | the widget file for this turn, relative to the flow file |
| `data` | what your agent fills its slots with: a file name or the object itself |
| `state` | the state the widget starts from, as `CK_SEED` |
| `carry` | `{ "to": "from" }`: copy keys of the last widget's saved state into this one's |
| `tap` | CSS selectors to press, in order, 250 ms apart |
| `expect` | keys the saved state must hold afterwards, compared exactly |
| `say` | what the person says to Muse before this turn; printed, not checked |
| `name` | names the step's pictures |

`charm-kit flow NAME.flow.json` plays every step on the Charm's emulator, writes a picture of each (two for a widget taller than the screen) and exits with 1 when any step fails, a widget that throws or logs an error included. It stands in for Muse and your agent: it never calls your tools. To test with them, give each step the data your tools returned in a real run.

## Rules `check` enforces

Errors stop the build:

1. A fragment only: no `<!DOCTYPE>`, `<html>`, `<head>` or `<body>`.
2. No `<form>`. Buttons with click handlers.
3. No network: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`.
4. No storage: `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`. Use `ck.state` ([state](../state/SKILL.md)).
5. No `$` in a script or style: Muse's chat reads `$...$` as math. Write `'$'` in a JS string. `build` escapes `$` in HTML text for you.
6. No template literal with `${`. Concatenate strings.
7. Images are `https` URLs or `data:` URLs.
8. The script parses.
9. No photos made by the script (`<img` in a string, `createElement('img')`, `.src =`). Write them in the markup.
10. The built widget is under 1 MB.

Warnings, fix them unless you have a reason:

- `position: fixed` and `100vh`: the iframe's height follows the content, so both misbehave.
- A hard-coded `#fff`, `#000`, `white` or `black`: use the kit's variables ([design](../design/SKILL.md)).
- A font size under 12 px.
- An emoji used as an icon: draw it with SVG or CSS.
- `alert`, `confirm`, `prompt`.
- A built size over 60 KB, or an inline image over 4 KB.
- Buttons but no `ck.state`: taps will be lost on reload.
- A kit class glued together in the script (`'ck-' + name`). The build only keeps the kit CSS it can see you using, so write class names out in full.

## Rules `check` can't see

- End every JS statement with a semicolon. `build` joins the script into one line.
- Comments in scripts are `/* */` or a whole line of `//`.
- Escape every piece of text you put into HTML with `ck.esc`.
- A product name, a price or an image comes from the state or the seed, never from the network.

## The kit in a widget

`ck.state`, `ck.set`, `ck.on`, `ck.turns`, `ck.money`, `ck.esc`, `ck.carousel`, `ck.deck`, `ck.dial`, `ck.spark`, `ck.mark`, `ck.buzz`, `ck.feel`, `ck.wave`, `ck.rhythm`, `ck.check`. Each is described where it is used: [show](../show/SKILL.md) for components, [state](../state/SKILL.md) for state and turns.

## References

- [references/contract.md](references/contract.md): what Muse told us its widgets accept.
- [references/quirks.md](references/quirks.md): what we measured on real devices.
