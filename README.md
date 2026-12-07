# Charm Kit

Build widgets for the Meta Muse Charm, with your coding agent, on your own computer.

A widget can be anything an agent or tool wants to put on the Charm: a clock, a timer, a breathing guide, the steps an agent is taking and the one question it needs you to answer, a glance at the weather, or a cart from a shopping tool. If your agent or MCP server can hand Muse a widget, Charm Kit is how you build it.

![Fields in motion: color behind the widget, drifting and breathing](gallery/motion.gif)

The Charm shows Muse's chat, and Muse can draw a small HTML widget right in it. Charm Kit gives you and your agent what that takes: components sized for a 300 px screen, a codebook that says which component fits which kind of information, rules your coding agent picks up by itself, and one command to check, build, preview and screenshot a widget.

![The codebook: each kind of information and its component on the Charm](gallery/codebook.png)

Nothing leaves your computer until you hand the finished widget to your own Muse.

**You need:** a Charm, a Muse account, Node 18 or later, and Chrome or Chromium for screenshots. No server, no public link, no Android phone.

## Install

Charm Kit isn't on npm yet, so grab it from here:

```console
$ git clone <this repo> charm-kit
$ cd charm-kit
$ npm link        # puts the charm-kit command on your PATH
```

Then use `charm-kit` anywhere. (Once it's on npm, `npx charm-kit` will work too.)

## A few words you'll see

- **Widget**: one small HTML file. Muse draws it in the chat, on your phone and on the Charm.
- **State**: what the widget remembers, like which items you tapped. Muse saves it and can read it.
- **Turn**: each time Muse answers. A widget can't change once it's in the chat, so the next turn draws a fresh one.
- **Seed**: the state a fresh widget starts from.
- **Codebook**: a table that says which component to use for which kind of information, so every widget reads the same way.
- **Field**: a full-screen color behind a widget, optionally slowly moving.

## What you can build

![What you can build: a clock, a timer, breathing, an agent's question, a glance and a cart](gallery/examples.png)

| Example | Shows |
|---|---|
| `clock.html` | a world clock that ticks with `ck.tick`; the city's time zone comes from the seed |
| `timer.html` | a kitchen timer with `ck.ring`; the end time is saved, so a new turn keeps counting |
| `breathe.html` | box breathing: a CSS orb, with the words kept in time by the clock |
| `agent.html` | an agent's steps by status mark, then a question; the tap is saved for the agent's next turn |
| `glance.html` | one label, one big value, one line, an optional trend: weather, steps, the next meeting |
| `shop.html` | a shopping flow: browse, a cart that scrolls when it runs long, done |
| `product-list.html` | a list your agent fills in with live results every turn; OpenCommerce's shopping skill ships it as is |
| `hello.html` | the smallest useful widget; copy it to start |

## Your first five minutes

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

Then send `widget.txt` to Muse with: "Render this as an inline HTML widget, exactly as written. Change nothing." It shows up on your phone and your Charm. Attach the file or paste it; don't retype it, since autocorrect mangles code.

## With your agent

Open the folder in any coding agent that reads `AGENTS.md` and ask for what you want, like "a widget that shows my next three meetings". The agent reads [AGENTS.md](AGENTS.md), loads the skills it needs, picks components from the codebook, and keeps running `check` and `shot` until the screen looks right.

| Skill | What it covers |
|---|---|
| [build-widget](skills/build-widget/SKILL.md) | the file, what Muse accepts, what `check` enforces |
| [show](skills/show/SKILL.md) | the codebook: each kind of information, its support on voice, the Charm and the phone |
| [design](skills/design/SKILL.md) | the screen, color, type, touch, motion |
| [state](skills/state/SKILL.md) | keeping state through taps, reloads and Muse's turns |
| [deliver-to-muse](skills/deliver-to-muse/SKILL.md) | handing a widget to Muse and hearing back |

## Widgets your agent fills in

Most widgets get built once. Some get new data every turn: search results, a list of orders. For those, write the widget with slots and let the agent fill them in.

```html
<div class="h">{{title}}</div>
<!-- ck-each products: One row per product. Copy the whole row for each product. -->
<div class="w" data-id="{{product_id}}">{{name}} <!-- ck-if was_price_text --><s>{{was_price_text}}</s><!-- /ck-if --></div>
<!-- /ck-each End of the row. -->
```

Put sample data next to it (`product-list.sample.json`) and `preview`, `shot` and `build` use it. When it looks right, `charm-kit template product-list.html` prints what your MCP server hands its agent: the slots in capitals, one row to copy, and the rest squashed onto one line. `--into SKILL.md --name product-list` drops it into your skill between two marker lines and stamps a hash, so a test on your side can catch anyone hand-editing the copy. `--check` tells you when the copy is behind the widget.

`examples/product-list.html` is a real one: OpenCommerce's shopping skill ships it exactly as built here. When a Muse quirk turns up while building it, the fix goes into the kit.

## The components

`examples/components.html` draws every kind in the codebook. Seed one to see it:

```console
$ charm-kit shot examples/components.html --state '{"show":"approve"}'
```

| Kind | Component | |
|---|---|---|
| `value` | `ck-amount` | one number, with a line of context |
| `values` | `ck-values` | two or three numbers read together |
| `thing` | `ck-card` | one item to look at |
| `which` | `ck-carousel` | a set to choose from; can move by itself until touched |
| `list` | `ck-rows` | a set to review, such as a cart |
| `change` | `ck-spark` | one measure over time, word-sized |
| `status` | `ck-mark` | where a task stands, read by shape |
| `approve` | `ck-amount`, `ck-rows`, `ck-btn` | one action waiting for the user's yes |
| `done` | `ck-done` | a finished action |

`examples/shop.html` puts several in one flow across Muse's turns: browse, check out, done.

![A flow across turns, step by step](gallery/flow.png)

A widget taller than the screen scrolls like any message in the chat, so a long cart needs no "and N more" line. In the animation below the gray dot is a finger, drawn as Android's Show taps option draws it.

![Scroll and touch: a finger scrolls a cart and buys, swipes a carousel and adds, and answers an agent](gallery/touch.gif)

## Fields

Put `ck-field` and a color on the widget: `ck-sea`, `ck-moss`, `ck-ember`, `ck-night`, `ck-dusk` or `ck-sun`. Text, rows and buttons turn to glass over it. Add `ck-drift` or `ck-breathe` for slow motion, which stops for anyone who asks for reduced motion.

![Fields: six colors](gallery/fields.png)

## The gallery

Every picture here is rendered from the real components, so it shows exactly what a widget looks like. `charm-kit gallery` draws them again after a change.

| Board | Shows |
|---|---|
| [codebook](gallery/codebook.png) | each kind of information and its component |
| [examples](gallery/examples.png) | what you can build: clock, timer, breathing, agent, glance, cart |
| [fields](gallery/fields.png) | the six field colors |
| [motion](gallery/motion.gif) | drift and breathe, as a GIF (needs ffmpeg) |
| [touch](gallery/touch.gif) | a finger scrolls, swipes and taps, as a GIF (needs ffmpeg) |
| [flow](gallery/flow.png) | one flow across turns, step by step |
| [states](gallery/states.png) | loading, empty, an older turn beside the newer one |
| [widths](gallery/widths.png) | one widget on the Charm and in the phone app |
| [spec](gallery/spec.png) | the screen, touch targets, color tokens, type and marks |

![Spec: screen, touch, color, type and marks](gallery/spec.png)

## Commands

```
charm-kit check FILE               check a widget against Muse's rules
charm-kit build FILE [-o OUT]      build the one-line widget Muse renders
      [--data JSON]                fill a widget's {{slots}} (default: FILE.sample.json)
charm-kit template FILE            print what an agent fills in, slots in CAPITALS
      [--into DOC.md --name NAME]  write it into a doc between charm-kit markers
      [--check]                    fail if the doc's copy is out of date
charm-kit preview FILE [--port N]  live preview that reloads when you save
charm-kit shot FILE [-o OUT.png]   screenshot on the Charm's screen
      [--state JSON] [--phone]     start from a state, or use the phone's width
charm-kit gallery [-o DIR]         render the gallery boards as PNGs
charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone over adb
```

No dependencies. `shot` and `gallery` use Chrome or Chromium; set `CHROME` to pick one. The GIFs in the gallery need ffmpeg.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says what you can add and what each kind needs. Teams can also keep their own components outside the kit and build on it privately.

## Things we learned the hard way

Muse has quirks: dollar signs read as math, photos added by a script show up broken, and more. Everything we've seen on real devices, and how to get around it, is in [quirks.md](skills/build-widget/references/quirks.md). `check` catches most of it for you.

MIT licensed. Meta, Muse and Charm are Meta's names, not ours; Charm Kit is not made or endorsed by Meta.
