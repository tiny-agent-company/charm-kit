# Charm Kit

Build widgets for the Meta Muse Charm, with your coding agent, on your own computer.

The Charm shows Muse's chat, and Muse can render a small HTML widget inside it. Charm Kit gives you and your agent what that takes: components sized for a 300 px screen, a codebook that says which component shows which kind of information, rules written as Agent Skills that Claude Code, Codex and other agents load on their own, and one command to check, build, preview and screenshot a widget.

![The codebook: each kind of information and its component on the Charm](gallery/codebook.png)

Nothing leaves your computer until you hand the finished widget to your own Muse. You need a Charm and a Muse account. You don't need an Android phone, a server or a public link.

## Your first five minutes

```console
# 1. Start from the example.
$ cp examples/hello.html widget.html

# 2. Check it against what Muse accepts.
$ npx charm-kit check widget.html
  Passes. 11.3 KB built.

# 3. See it on the Charm's screen.
$ npx charm-kit shot widget.html
  widget-charm.png

# 4. Tap through it. The page reloads when you save, and plays Muse:
#    its theme, its state bridge, and a new widget each turn.
$ npx charm-kit preview widget.html
  Preview of widget.html at http://127.0.0.1:4567/  (only this computer can open it)

# 5. Build the one line Muse renders.
$ npx charm-kit build widget.html > widget.txt
```

Then give `widget.txt` to Muse, with: "Render this as an inline HTML widget, exactly as written. Change nothing." It shows on your phone and your Charm.

## With your agent

Open the folder in Claude Code, Codex or any agent that reads `AGENTS.md` and ask for what you want: "a widget that shows my three next meetings". The agent reads [AGENTS.md](AGENTS.md), loads the skills it needs, picks components from the codebook, and runs `check` and `shot` until the screen is right.

| Skill | What it covers |
|---|---|
| [build-widget](skills/build-widget/SKILL.md) | the file, what Muse accepts, what `check` enforces |
| [show](skills/show/SKILL.md) | the codebook: each kind of information, its support on voice, the Charm and the phone |
| [design](skills/design/SKILL.md) | the screen, color, type, touch, motion |
| [state](skills/state/SKILL.md) | keeping state through taps, reloads and Muse's turns |
| [deliver-to-muse](skills/deliver-to-muse/SKILL.md) | handing a widget to Muse and hearing back |

## The components

`examples/components.html` draws every kind in the codebook. Seed one to see it:

```console
$ npx charm-kit shot examples/components.html --state '{"show":"approve"}'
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
| `approve` | `ck-amount`, `ck-rows`, `ck-key` | one action waiting for a spoken yes |
| `done` | `ck-done` | a finished action |

`examples/shop.html` puts them together: browse, check out, done.

![The shop example, step by step](gallery/flow.png)

## The gallery

Every picture here is rendered from the real components, so it shows exactly what a widget looks like. `charm-kit gallery` draws them again after a change.

| Board | Shows |
|---|---|
| [codebook](gallery/codebook.png) | each kind of information and its component |
| [flow](gallery/flow.png) | the shop example, step by step |
| [states](gallery/states.png) | loading, empty, an older turn beside the newer one |
| [widths](gallery/widths.png) | one widget on the Charm and in the phone app |
| [spec](gallery/spec.png) | the screen, touch targets, color tokens, type and marks |

![Spec: screen, touch, color, type and marks](gallery/spec.png)

## Commands

```
charm-kit check FILE               check a widget against Muse's rules
charm-kit build FILE [-o OUT]      build the one-line widget Muse renders
charm-kit preview FILE [--port N]  live preview that reloads when you save
charm-kit shot FILE [-o OUT.png]   screenshot on the Charm's screen
      [--state JSON] [--phone]     start from a state, or use the phone's width
charm-kit gallery [-o DIR]         render the gallery boards as PNGs
charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone over adb
```

Node 18 or later, and no dependencies. `shot` uses Chrome or Chromium; set `CHROME` to pick one.

## Why it is built this way

[DECISIONS.md](DECISIONS.md) lists every choice with what was turned down. What we measured on real devices is in [skills/build-widget/references/quirks.md](skills/build-widget/references/quirks.md).

Charm Kit is not made or endorsed by Meta.
