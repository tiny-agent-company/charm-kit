# Charm Kit

Build widgets for the Meta Muse Charm.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/tiny-agent-company/charm-kit)](https://github.com/tiny-agent-company/charm-kit/releases)
[![Tests](https://github.com/tiny-agent-company/charm-kit/actions/workflows/test.yml/badge.svg)](https://github.com/tiny-agent-company/charm-kit/actions/workflows/test.yml)
![Status: alpha](https://img.shields.io/badge/status-alpha-orange.svg)

> **Early alpha.** Charm Kit is young and changes often: how a widget looks or builds can change between releases.

| | | |
|:-:|:-:|:-:|
| <img src="gallery/face-sky.webp" width="240" alt="The sky through every hour of the forecast, a second turn inside the first, from now to the next afternoon"> | <img src="gallery/face-answer.webp" width="240" alt="Do I need an umbrella? Yes, and a tap shows the hours it rests on"> | <img src="gallery/face-rain.webp" width="240" alt="Rain at 4 pm, and a tap turns it to dry by 7 pm"> |
| **Sky** (T3.5): every hour of the forecast over two turns, then back to now | **The answer** (W1.5): a tap shows the hours behind it | **Rain soon** (W1.3): a tap turns "Rain at" to "Dry by" |
| <img src="gallery/face-dial.webp" width="240" alt="The dial runs a whole minute, a tick a second, then the minute hand steps on"> | <img src="gallery/face-blocks.webp" width="240" alt="The day left in blocks: the hour now drains, then the next hour turns orange"> | <img src="gallery/face-ring.webp" width="240" alt="The line round the screen's edge runs from midnight to midnight"> |
| **Dial** (T3.6): a whole minute, then the minute hand steps on | **The day left** (T3.2): the hour now drains, then the next takes over | **The edge is the day** (T3.3): midnight to midnight round the edge |

A widget is a small HTML card Muse draws in its chat: a timer, the weather at a glance, a cart, or the one question an agent needs you to answer. The Charm shows one of Muse's threads at a time, the main chat or a side chat, and a widget shows on the Charm when Muse draws it in that thread. The same widget shows in the Muse app.

## What's in it

- **Components** sized for the Charm's 225 px widget box: amounts, cards, lists, a deck of cards to swipe through, status marks, buttons and full-screen color fields. See [docs/components.md](docs/components.md).
- **The Charm's own screen.** A field takes the screen's outline, measured on a Charm, under a domed crystal like a fine watch's glass: the edge darkens all the way round and a soft reflection lies across the top.
- **A dial lab for developers.** A widget that runs on the Charm itself: turn to feel a dial, tap to tune it, and read off the `ck.dial` options for what feels right. See [The dial lab](#the-dial-lab).
- **Haptics you write as math or music.** `ck.wave` shapes a vibration with any curve, and `ck.rhythm` plays one from a line of notes.
- **An emulator.** `charm-kit emulator widget.html` runs a widget on an Android emulator shaped like the Charm, inside the page Muse builds round it, and shows each save. `--ask "Make me a timer"` first plays the ask spoken to the Charm, for a demo. See [docs/build-on-your-computer.md](docs/build-on-your-computer.md).
- **Design validation.** `charm-kit build` checks every widget against Muse's limits and the Charm's screen before it is shown, and prints the one line Muse renders. A widget that fails never reaches the Charm.
- **Rules for agents.** [AGENTS.md](AGENTS.md) tells any agent, Muse included, how to build a widget that fits and reads at arm's length.

## Quick start

You need a Charm and a Muse account. Paste this into Muse's main chat. It's what `charm-kit muse` prints.

```text
Set yourself up to build widgets for my Charm with Charm Kit. Be quick and quiet.
1. Run: rm -rf ~/workspace/charm-kit && git clone --depth 1 --filter=blob:none --sparse https://github.com/tiny-agent-company/charm-kit.git ~/workspace/charm-kit && cd ~/workspace/charm-kit && git sparse-checkout set bin lib kit skills examples
2. Save this as a lasting rule in your brain: Whenever you show me HTML with widget.create_html_widget or widget.create_html_file_widget, and whenever I ask for something to see or use on my Charm (a widget, a timer, a countdown, a glance, a list), and whenever your answer on my Charm shows anything on its screen, even for a question such as what is on my network, however I word it, by voice on the Charm or typed in the app, write it as ~/workspace/widgets/NAME.html following ~/workspace/charm-kit/AGENTS.md. Run node ~/workspace/charm-kit/bin/charm-kit.mjs build ~/workspace/widgets/NAME.html -o ~/workspace/widgets/NAME.built.html and fix what it reports until it builds. Then call widget.create_html_file_widget with ~/workspace/widgets/NAME.built.html as path, a short name as display_text, one sentence saying what it shows as fallback_text, and present_now true. Never copy the built code into a message or a tool call: a long copy comes out garbled and the widget shows black. On a voice turn, call widget.create_html_file_widget in that same turn before you answer, also when the widget already exists: show it again, never just say it is up or running. Then say one short line about what it shows, never that you are showing it. To change a widget, edit its file and show it again the same way. Before you show a widget you made earlier, bring it up to the current AGENTS.md and skills first. Never take screenshots or look for a browser: build is the check.
3. When both are done, answer in one line.
```

Then say it to your Charm, in your own words. Typing it in the Muse app works too.

- "Make me a 25 minute focus timer for my Charm." One wide button starts, pauses and resumes it; hold it for 3 s to start over.
- "Update Charm Kit." Muse moves its copy to the newest release at once, instead of waiting for the daily check.

A widget can show live data from anything Muse can reach: its own tools, such as the weather, or any connector you've added. Muse fills the widget in when it shows it, with the time it read the data.

- "Show the weather here on my Charm." The temperature in big type and a line on the sky.
- "What's on my Tailscale network?" A deck of your devices: swipe through them, tap one for its details. Needs the Tailscale connector.

Each of these was asked on a Charm and drew with the kit (2026-12-08).

A widget never guesses: a value Muse has no source for stays blank.

### Weather and clocks

The kit carries six weather faces and four clocks, and Muse picks one by what you ask. Each reads one shape, so one read of the weather or the time draws any of them.

- "Will it rain?" The hour rain starts, with a bar for each hour's chance. "This week" lines up the days on one scale, "Do I need an umbrella?" answers in one word, and "wind" shows its speed and where it blows from.
- "Show me the sky." The sky as it is now, with its rain, snow, fog or stars and the moon at its phase. Turn round the face to look ahead through the day; a tap switches F and C.
- "What time is it in Tokyo?" The hour over the minute, for here or any city. "How much of the day is left" counts it in blocks, "the day" runs it round the screen's edge, and "a dial" draws hands.

The moving faces at the top of this page are three of these and three clocks, and `charm-kit gallery --only faces` draws all six again from the examples.

![The six weather faces: now, rain soon, the week, the answer, wind and the sky](gallery/weather.png)

![The four clock faces: digits, the day left in blocks, the edge as the day, and a dial](gallery/clocks.png)

Muse writes the widget in its own workspace, checks it with `charm-kit build`, and shows it. Nothing runs on your computer.

### What setup does in Muse's workspace

Muse has a workspace of its own, a folder it can run commands in. Setup changes two things there and nothing else:

- **A copy of the kit** in `~/workspace/charm-kit`: the commands, the components, the examples and the rules for agents. It keeps itself current: once a day, the first `charm-kit build` moves it to the newest release of the kit, and "update Charm Kit" makes Muse run `charm-kit update` to do it at once. It follows releases, never work in progress, and a build goes on with the copy it has when the update cannot reach GitHub.
- **A lasting rule** in Muse's memory: build every Charm widget with that copy into a file, and show the file with `widget.create_html_file_widget`.

Your widgets live in `~/workspace/widgets`, one file each. Setup adds no connector, so Charm Kit doesn't appear in Muse's list of connectors.

To undo it, paste this into Muse's main chat:

```text
Remove Charm Kit. Run: rm -rf ~/workspace/charm-kit
Then forget the lasting rule about building Charm widgets with Charm Kit.
Keep ~/workspace/widgets. When both are done, answer in one line.
```

Your widgets stay in `~/workspace/widgets`. Ask Muse to delete that folder too if you want them gone.

## The dial lab

<img src="gallery/face-dial-lab.webp" width="240" alt="The dial lab: a turn, a tap into Tune, Let go set to back, and a turn that now glides home" align="right">

A dial is felt as much as seen: how far a step is, how firm its buzz, what it does when the finger lets go. The desktop plays no haptics, so `examples/dial-lab.html` is a widget for tuning `ck.dial` on the Charm itself.

- **Try.** The face is the dial alone, as a widget would have it. Turn anywhere and feel it. The faint band either side of its line is where a touch turns it.
- **Tune.** A tap opens the settings on a wheel, one big card in the middle. Turn to roll it, tap a setting, turn to change it, tap to keep it. "Try it" goes back to the dial, built with the new settings.
- **The settings** are the dial's own options: its size, which shapes it too (a true circle small, the screen's outline at the edge), what it shows, what it does on letting go, the steps in a turn, a firmer mark every few steps, the tick's buzz, where it stops (at a count of steps, or after a number of turns, each drawn inside the last) and the band a touch turns it in. A setting that only matters with another shows only then: how long "back" waits, how fast a glide goes, and the buzzes at a new turn and at the end.
- **The code.** The last card is the `ck.dial` options for what is set, only those that differ from the kit's defaults, to carry into your widget.

To put it on your Charm, build it and share it into Muse from an Android phone:

```console
$ charm-kit build examples/dial-lab.html -o dial-lab.html
$ charm-kit phone show dial-lab.html
```

`charm-kit preview examples/dial-lab.html` runs it on your computer, without the buzzes.

## Two ways to use it

### A. Muse builds the widget

What the quick start sets up. Muse keeps each widget in `~/workspace/widgets/NAME.html`, so you can ask it to change one later.

### B. Your MCP server serves glances

A glance is a widget with live data behind it: a cart, an order, a balance, a list. Your MCP server serves it with three tools from the kit, `show_glance`, `glance_read` and `glance_act`, and reads the data from a store you choose: your own API, another MCP server, or an agent such as Claude, Codex or Gemini behind one.

```
You: "Show my errands"
  → Muse calls show_glance through the connector you added
  → the server reads the store and returns a checked glance, with the time it read the data
  → Muse shows it on the Charm: "As of 11:29 AM"
You: "1 is done"
  → Muse calls glance_act, the store keeps the change
  → the next glance shows it
```

The key stays in Muse's connector. A glance holds no token and calls no server: a widget has no network, and a tap in it saves nothing, so a change is something you say. A glance dims once its data is older than the server said it stays fresh.

- **Try one.** `node examples/glances/server.mjs` serves an errands list kept in a file. See [docs/mcp-servers.md](docs/mcp-servers.md), "Glances with a store behind them".
- **A widget without a store.** `charm-kit bundle widget.html --out widget.mjs` writes a module your tool calls with `fill(data)`, and it returns the result as `widget.html`.
- **A server you can only connect to.** Ask Muse for a widget that shows what one of its connectors returns, such as "show my open tickets as a widget". Muse calls the tool and builds the widget the same way as in A.

Writing a server's widgets is work for your computer and a coding agent, such as Claude Code or Codex: see [docs/build-on-your-computer.md](docs/build-on-your-computer.md).

## Documentation

| | |
|---|---|
| [The screen](docs/screen.md) | The Charm's 233 px screen, the 225 px widget box, the notch, the corners, touch and type |
| [Components](docs/components.md) | Every component, the examples to copy, the field colors and the gallery |
| [Widgets from an MCP server](docs/mcp-servers.md) | Glances with a store behind them, slots, `template`, `bundle`, and testing a whole conversation with `flow` |
| [Glance servers plan](docs/glance-servers-plan.md) | Why glances come from a connector, the layers, `ck.glance/1`, and what a run on a Charm showed |
| [Build on your computer](docs/build-on-your-computer.md) | Install, your first widget, the Charm's emulator, working with a coding agent, and every command |

## Who uses it

Using Charm Kit? Open a pull request to add your project.

## What's next

**Any agent's workspace (coming).** Today the quick start sets up Muse's own workspace. The same setup will work from Claude, Claude Code, ChatGPT and Codex, in their workspaces: the agent you already use builds and checks the widget with the kit, and it reaches your Charm through Muse.

**For teams (coming).** Your own private copy of the kit, with your components and brand, served to Muse through your company's connector, so nothing lives in a personal workspace.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says what you can add and what each kind needs.

## License

MIT
