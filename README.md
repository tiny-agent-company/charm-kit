# Charm Kit

Welcome! We made Charm Kit so you can build small widgets for the Meta Muse Charm, quickly and easily.

A widget here is a small interactive element Muse can show on the Charm — a clock, a timer, a breathing guide, and more: the weather at a glance, a shopping cart, or the steps an agent is taking, and the one question it needs you to answer.

![Fields in motion: color behind the widget, drifting and breathing](gallery/motion.gif)

The Charm shows Muse's chat, and Muse can draw a small HTML widget right in it. Charm Kit gives you what you need to build one: components sized for the Charm's 233 px screen, a codebook that shows which component to use and when, rules your coding agent picks up on its own, and one command to check, build, preview, and screenshot a widget.

![The codebook: each kind of information and its component on the Charm](gallery/codebook.png)

## The screen

![The Charm's screen: a 233 px screen, Muse's 225 px widget box, and where content stays clear of the notch and corners](gallery/screen.png)

| | |
|---|---|
| **Screen** | 233 × 233 CSS px at a pixel ratio of 2 (a 466 px panel) |
| **Widget** | 225 × 225, 4 px in from each edge. It scrolls inside that box. |
| **Ring** | Muse draws the 4 px round the box. No widget can paint there. |
| **Corners** | The screen is a superellipse with exponent 3.5. A field takes that outline on the Charm by itself, so it fills the screen to its edge. `examples/calibrate.html` checks it on your Charm. |
| **Phone app** | The same widget gets 349 px |
| **Notch** | 51 px wide, 21 px deep, top centre |
| **Clear space** | 22 px at the top, 19 px at the sides and bottom. The kit adds it on the Charm by itself. |
| **Touch** | Every target at least 44 px tall. One main action, pinned at the bottom. |
| **Type** | 30 for an amount, 18 for a title, 15 for body text, 13 for a cue |

**You need:** a Charm and a Muse account. That's all for day one: Muse runs the kit in its own workspace.

## Day one: Muse builds your widgets

Paste this message into Muse's main chat, because the Charm shows the main chat. It's what `charm-kit muse` prints.

```text
Set yourself up to build widgets for my Charm with Charm Kit. Be quick and quiet.
1. Run: rm -rf ~/workspace/charm-kit && git clone --depth 1 --filter=blob:none --sparse https://github.com/tiny-agent-company/charm-kit.git ~/workspace/charm-kit && cd ~/workspace/charm-kit && git sparse-checkout set bin lib kit skills
2. Save this as a lasting rule in your brain: When I ask for a widget for my Charm, write it as ~/workspace/widgets/NAME.html following ~/workspace/charm-kit/AGENTS.md. Run node ~/workspace/charm-kit/bin/charm-kit.mjs build ~/workspace/widgets/NAME.html and fix what it reports until it builds. Then call widget.create_html_widget with the line it prints as html, exactly as printed, a short name as display_text, one sentence saying what it shows as fallback_text, and present_now true. To change a widget, edit its file and show it again the same way. Never take screenshots or look for a browser: build is the check.
3. When both are done, answer in one line.
```

Muse clones the kit into its workspace, saves a rule for building widgets, and answers in one line. Then ask in the main chat:

- "Make me a 25 minute focus timer for my Charm." The widget shows on the Charm.
- "Make it 50 minutes." The same widget comes back changed.

On our Charm, setup took about 80 s, the first widget about 130 s and the change about 60 s. Muse writes each widget to `~/workspace/widgets/NAME.html` and runs `charm-kit build` on it before it shows anything.

To build on your own computer with your own coding agent, such as Claude Code or Codex, install the kit below. That needs Node 18 or later, and Chrome or Chromium for `charm-kit shot`.

## Install

Charm Kit isn't on npm yet, so please grab it from here:

```console
$ git clone https://github.com/tiny-agent-company/charm-kit.git
$ cd charm-kit
$ npm link        # puts the charm-kit command on your PATH
```

You can then use `charm-kit` anywhere. Once it's on npm, `npx charm-kit` will work too.

## A few words you'll see

We use a few terms throughout. Here they are, in plain language:

- **Widget**: one small HTML file. Muse draws it in the chat, on your phone, and on the Charm.
- **State**: what the widget remembers, like which items you tapped. Muse saves it and can read it.
- **Turn**: each time Muse answers. A widget can't change once it's in the chat, so the next turn draws a fresh one.
- **Seed**: the state a fresh widget starts from.
- **Codebook**: a table that shows which component to use for which kind of information, so every widget reads the same way.
- **Field**: a full-screen color behind a widget. It can also move, slowly.

## What you can build

![What you can build: a clock, a timer, breathing, an agent's question, a glance and a cart](gallery/examples.png)

The easiest way to start is to copy an example and make it your own:

| Example | Shows |
|---|---|
| `clock.html` | A world clock that ticks with `ck.tick`; the city's time zone comes from the seed |
| `timer.html` | A kitchen timer with `ck.ring`; the end time is saved, so a new turn keeps counting |
| `breathe.html` | Box breathing: a CSS orb, with the words kept in time by the clock |
| `agent.html` | An agent's steps by status mark, then a question; the tap is saved for the agent's next turn |
| `glance.html` | One label, one big value, one line, and an optional trend: weather, steps, the next meeting |
| `shop.html` | A shopping flow: browse, a cart that scrolls when it runs long, done |
| `product-list.html` | A list your agent fills in with live results every turn; opencommerce ships it as is |
| `hello.html` | The smallest useful widget. Copy it to start |

## Your first widget

The process:

```console
# 1. Start from the example.
$ cp examples/hello.html widget.html

# 2. Check it against what Muse accepts.
$ charm-kit check widget.html
  Passes. 6.0 KB built.

# 3. See it on the Charm's screen.
$ charm-kit shot widget.html
  widget-charm.png

# 4. Tap through it. The page reloads when you save, and acts like Muse:
#    same theme, same saved state, a fresh widget each turn.
$ charm-kit preview widget.html
  Preview of widget.html at http://127.0.0.1:4567/  (only this computer can open it)

# 5. Build the one line Muse renders.
$ charm-kit build widget.html > widget.txt
```

Then attach `widget.txt` (the file itself) to a Muse message that says: "Render this as an inline HTML widget, exactly as written. Change nothing." It shows up on your phone and your Charm. Don't copy the text out of the file and type it in, since autocorrect mangles code.

## Working with your agent

Open the folder in any coding agent that reads `AGENTS.md` and ask for what you want, in your own words — for example, "a widget that shows my next three meetings". The agent reads [AGENTS.md](AGENTS.md), loads the skills it needs, picks components from the codebook, and keeps running `check` and `shot` until every screen fits the Charm, reads at arm's length, and shows what you asked for. [AGENTS.md](AGENTS.md#what-to-look-for-in-the-picture) has the full list it checks.

These are the skills it uses:

| Skill | What it covers |
|---|---|
| [build-widget](skills/build-widget/SKILL.md) | The file, what Muse accepts, and what `check` enforces |
| [show](skills/show/SKILL.md) | The codebook: each kind of information, and its support on voice, the Charm, and the phone |
| [design](skills/design/SKILL.md) | The screen, color, type, touch, and motion |
| [state](skills/state/SKILL.md) | Keeping state through taps, reloads, and Muse's turns |
| [deliver-to-muse](skills/deliver-to-muse/SKILL.md) | Handing a widget to Muse and hearing back |

### As a tool server

Any agent that takes MCP tool servers can build with the kit without opening this folder. Add a server whose command is `charm-kit serve`. It offers four tools: `guide` (the rules, read first), `codebook`, `check` and `build`. It stores nothing between calls.

## Show your widgets on the Charm

`charm-kit serve` with a folder or a git repository starts an MCP server that Muse connects to. Say "Show my focus timer" on the Charm, and Muse asks the server for the widget and draws it. Nothing goes through a phone or a cable.

Day one takes three steps. Open a tunnel to get an https address for your computer, then serve your widgets with that address:

```console
$ cloudflared tunnel --url http://localhost:8787
...  https://quiet-river-1234.trycloudflare.com
$ charm-kit serve ./widgets --public-url https://quiet-river-1234.trycloudflare.com
Serving the widgets in /home/you/widgets at http://127.0.0.1:8787/mcp, token required

Paste this into Muse:

Add the remote MCP server https://quiet-river-1234.trycloudflare.com/mcp?key=... as a connector named my-widgets. ...
```

Paste the message into Muse. Muse adds the connector and keeps a rule to call `show_widget` whenever you ask for a widget, so you never fill in a connector form. After that, change a widget and ask for it again: the server reads the file on every call, so there is nothing to rebuild or reconnect.

The token locks the server. The kit makes one the first time and keeps it in `~/.config/charm-kit/token`, readable only by you, so a restart keeps the connector working. Set `CHARM_KIT_TOKEN` to use your own. `charm-kit connect URL` prints the message again for a new address.

The server has two tools. `list_widgets` names the widgets: `focus-timer.html` is `focus-timer`. `show_widget` builds one and returns the three things `widget.create_html_widget` takes: `html`, `display_text` and `fallback_text`. It can start the widget in a state from `focus-timer.states.json`, fill its slots from `data` or `focus-timer.sample.json`, and read any branch, tag or commit when the widgets live in git. The widget's `<title>` names the card, and `<meta name="description">` is what Muse says when it can't draw it. Every widget is checked as it is built, so one that fails `check` never reaches the Charm.

Point it at a repository and a push is live on the next call:

```console
$ charm-kit serve https://github.com/you/widgets.git --ref main
```

### Host your own

Muse reaches the server over HTTPS from the internet, and the server won't send anything in the clear over a network. Run it one of three ways:

- **From your own computer, while you build.** Leave the server on `127.0.0.1` and open a tunnel that gives it an https address. `cloudflared tunnel --url http://localhost:8787` needs no account, and `ngrok http 8787` and `tailscale funnel 8787` work too. Stop the tunnel, and the server is private again.
- **With your own certificate**, on any machine you can reach: `charm-kit serve ./widgets --host 0.0.0.0 --cert cert.pem --key key.pem`. `tailscale cert` or Let's Encrypt gives you one.
- **Behind a host that serves HTTPS**, such as Fly.io, Render or Railway: `charm-kit serve ./widgets --host 0.0.0.0 --behind-https`. The port comes from `$PORT`. With your widgets in a repository, the host needs only this repository, Node 18 and git, and this start command: `node bin/charm-kit.mjs serve https://github.com/you/widgets.git --host 0.0.0.0 --behind-https`.

The server takes the token as a bearer token, or in the address as `?key=TOKEN`, which is how the Muse message carries it. It keeps no state and no logs, and serves with no token only when you pass `--no-token`. On your own computer, with no token, it refuses any request from a web page, so a site you visit can't reach it.

## Widgets your agent fills in

Most widgets are built once. Some need new data every turn — search results, a list of orders, and so on. For those, you write the widget with slots, and your agent fills them in each turn:

```html
<div class="h">{{title}}</div>
<!-- ck-each products: One row per product. Copy the whole row for each product. -->
<div class="w" data-id="{{product_id}}">{{name}} <!-- ck-if was_price_text --><s>{{was_price_text}}</s><!-- /ck-if --></div>
<!-- /ck-each End of the row. -->
```

To try it, put sample data next to the widget (`product-list.sample.json`). `preview`, `shot`, and `build` will use it, so you can see the widget with real-looking data.

A widget can be in more than one state: browsing, at checkout, done. List them in a states file next to it, and `shot` takes a picture of each one, so you see every screen and not just the first:

```json
{ "browse": { "step": "browse", "added": [] }, "checkout": { "step": "checkout", "added": ["cone", "mug"] } }
```

`charm-kit shot shop.html` then writes `shop-charm-browse.png` and `shop-charm-checkout.png`. `--state` still takes one picture of the state you give it.

When it looks right, `charm-kit template product-list.html` prints what your MCP server hands its agent: the slots in capitals, one row to copy, and the rest on one line. `--into SKILL.md --name product-list` puts it into your skill between two marker lines and adds a hash, so a test on your side can tell if someone edits the copy by hand. `--check` tells you when the copy is out of date.


## Serve your widget from your server

A template in your skill reaches Muse only as fast as Muse refreshes its copy of the skill, and the agent still copies it by hand. If your MCP server already has the data, let the server fill the widget instead. Every result then carries the finished widget, and a change to it is live the moment you deploy.

```console
$ charm-kit bundle product-list.html --out server/product-list.widget.mjs
Wrote server/product-list.widget.mjs, 5.4 KB.
```

The module has no imports, so your server doesn't need the kit installed:

```js
import { fill } from './product-list.widget.mjs';

return { products, widget: { html: fill({ title: 'Pour-over coffee', products }) } };
```

`fill` escapes every value and turns it into the plain ASCII Muse accepts, so the result is the same as `build` makes from that data. Your skill then says one thing: pass `widget.html` to `widget.create_html_widget` as it is. Commit the module and add `charm-kit bundle product-list.html --out server/product-list.widget.mjs --check` to your tests, so a stale copy fails them.

## Test a whole conversation

A real conversation is more than one widget. The person taps a few things, says something to Muse, and your agent shows the next widget, seeded from what the last one saved. A flow file plays that out on your computer, with no phone and no agent:

```json
{
  "steps": [
    { "widget": "product-list.html" },
    { "say": "Add the paper filters", "widget": "cart.html", "data": "cart.sample.json", "tap": [".ck-x"], "expect": { "removed": ["l1"] } }
  ]
}
```

```console
$ charm-kit flow shopping.flow.json
ok   01-product-list  shopping-flow/01-product-list.png
  You say: "Add the paper filters"
ok   02-cart  shopping-flow/02-cart.png
Every step passed. Open shopping-flow/review.html to review it.
```

Each step names a widget, the data your agent would fill it with, the state it starts from, the controls to tap (CSS selectors, in order), and the state it should have saved. `carry` copies keys from the last widget's state into the next one, the way your agent seeds a new turn. A step fails on a wrong state, on a tap that finds nothing to press, or on an error in the widget, and `flow` exits with 1, so it runs in CI. `review.html` puts it all on one page for a person to read: what was said, each widget's pictures, what it saved, and what failed. Read the pictures too: a passing state doesn't prove the screen fits. You don't need a phone for any of it.

## The components

These are the building blocks. `examples/components.html` draws every kind in the codebook, so you can see each one before you use it:

```console
$ charm-kit shot examples/components.html --state '{"show":"approve"}'
```

| Kind | Component | |
|---|---|---|
| `value` | `ck-amount` | One number, with a line of context |
| `values` | `ck-values` | Two or three numbers read together |
| `thing` | `ck-card` | One item to look at |
| `which` | `ck-carousel` | A set to choose from; can move by itself until touched |
| `list` | `ck-rows` | A set to review, such as a cart |
| `change` | `ck-spark` | One measure over time, word-sized |
| `status` | `ck-mark` | Where a task stands, read by shape |
| `approve` | `ck-amount`, `ck-rows`, `ck-btn` | One action waiting for the user's yes |
| `done` | `ck-done` | A finished action |

`examples/shop.html` uses several of these in one flow across Muse's turns: browse, check out, done.

![A flow across turns, step by step](gallery/flow.png)

On the Charm, a cart longer than the screen keeps the rows that fit and says the rest in one line: call `ck.more(rows)` once the rows are drawn, and it adds "and 2 more". In the animation below, the gray dot is a finger, drawn as Android's Show taps option draws it.

![Touch: a finger buys from a cart, swipes a carousel and adds, and answers an agent](gallery/touch.gif)

## Fields

To add color, put `ck-field` on the widget and pick one: `ck-sea`, `ck-moss`, `ck-ember`, `ck-night`, `ck-dusk`, or `ck-sun`. Text, rows, and buttons turn to glass over it. Add `ck-drift` or `ck-breathe` for slow motion. The motion stops if someone has asked for reduced motion.

![Fields: six colors](gallery/fields.png)

## The gallery

Every picture here is made from the real components, so it shows you exactly what a widget looks like. If you change something, `charm-kit gallery` draws them all again.

| Board | Shows |
|---|---|
| [codebook](gallery/codebook.png) | Each kind of information and its component |
| [examples](gallery/examples.png) | What you can build: clock, timer, breathing, agent, glance, cart |
| [fields](gallery/fields.png) | The six field colors |
| [motion](gallery/motion.gif) | Drift and breathe, as a GIF (needs ffmpeg) |
| [touch](gallery/touch.gif) | A finger scrolls, swipes and taps, as a GIF (needs ffmpeg) |
| [flow](gallery/flow.png) | One flow across turns, step by step |
| [states](gallery/states.png) | Loading, empty, an older turn beside the newer one |
| [widths](gallery/widths.png) | One widget on the Charm and in the phone app |
| [screen](gallery/screen.png) | One Charm, large: the screen, the widget box and the clear space |
| [spec](gallery/spec.png) | The screen, touch targets, color tokens, type and marks |


## Commands

Here is everything `charm-kit` can do:

```
charm-kit muse [--repo URL]        print the message that sets Muse up to build widgets itself
charm-kit check FILE               check a widget against Muse's rules
charm-kit build FILE [-o OUT]      build the one-line widget Muse renders
      [--data JSON]                fill a widget's {{slots}} (default: FILE.sample.json)
charm-kit template FILE            print what an agent fills in, slots in CAPITALS
charm-kit bundle FILE --out F.mjs  write a module your server imports to fill the widget with live data
      [--into DOC.md --name NAME]  write it into a doc between charm-kit markers
      [--check]                    fail if the doc's copy is out of date
charm-kit preview FILE [--port N]  live preview that reloads when you save
charm-kit shot FILE [-o OUT.png]   screenshot on the Charm's screen
      [--state JSON] [--phone]     start from a state, or use the phone's width
charm-kit flow FILE.flow.json      play a conversation turn by turn: taps, saved state, a picture per step
      [-o DIR] [--phone]
charm-kit gallery [-o DIR]         render the gallery boards as PNGs
charm-kit serve                    the kit as an MCP tool server over stdio: guide, codebook, check, build
charm-kit serve DIR|REPO           your widgets as an MCP server Muse connects to: list_widgets, show_widget
      [--ref REF] [--port N] [--host H] [--cert F --key F] [--behind-https] [--public-url URL] [--no-token]
charm-kit connect URL [--name N]   print the message to paste into Muse to add your widget server
charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone over adb
```

There are no dependencies. `shot`, `flow` and `gallery` use Chrome or Chromium; set `CHROME` to pick one. The GIFs in the gallery need ffmpeg.

## Who uses it

| Project | By | What it uses |
|---|---|---|
| [opencommerce](https://opencommerce.sh) | Agentcard | its shopping list, cart and order widgets, built and checked with the kit and drawn with live data by its MCP server through `charm-kit bundle` |

Using `charm-kit`? Open a PR to add your product to the index.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains what you can add and what each kind needs. Teams can also keep their own components outside the kit and build on it privately.

Thanks for trying Charm Kit. We hope you enjoy building with it.

MIT licensed.
