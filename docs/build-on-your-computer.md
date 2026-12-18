# Build on your computer

Install the kit when you write widgets or an MCP server with a coding agent, such as Claude Code or Codex. You need Node 18 or later. `shot` and `flow` take their pictures on the Charm's emulator, which `charm-kit emulator setup` installs on a Mac, or in Chrome or Chromium where it cannot start; `gallery` uses Chrome.

## Install

Charm Kit isn't on npm yet, so please grab it from here:

```console
$ git clone https://github.com/tiny-agent-company/charm-kit.git
$ cd charm-kit
$ npm link        # puts the charm-kit command on your PATH
```

You can then use `charm-kit` anywhere. Once it's on npm, `npx charm-kit` will work too.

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

## The Charm's emulator

`charm-kit emulator widget.html` runs the widget on an Android emulator shaped like the Charm: a 466 px square panel at twice density, the screen's own outline, the notch, and the page Muse builds round a widget, 8 px padding and the `hatchWidget` state API included. Taps work, state is kept between loads, and a vibration lights the screen's edge so it shows on a recording. Each save shows the new build. For a demo, `--ask "Make me a 25 minute focus timer"` first plays the ask as it happens on a Charm: the screen listens, the words come in, Muse works, and the widget arrives.

On a Mac, one command installs what it needs and starts it once:

```
$ charm-kit emulator setup
```

It installs, with Homebrew, whatever is missing: Java, Android's command-line tools, the emulator, an Android 16 image for your processor (about 1.5 GB), and scrcpy for the window. Then it fetches the emulator app and makes the device. Run it again any time; it skips what is there. On Linux or Windows, install the Android SDK command-line tools and the same packages with `sdkmanager`, which the command names when you run it there. You never build the emulator app: the kit downloads the version it needs from the kit's releases, once, into `~/Library/Caches/charm-kit`, and installs it on the device. One you build yourself in `emulator/android` is used instead when it is that version.

The first run makes the device, `charm`, boots Android, and saves a snapshot of the booted device. Every later start begins from that snapshot, in about 2 s on an M5 where a boot takes 14 s, and nothing a run does is saved into it. The device keeps running after the command ends, so the next `charm-kit emulator` uses it at once; `charm-kit emulator stop` stops it. A save shows on the screen in under a second.

`charm-kit shot` and `charm-kit flow` take their pictures on the emulator whenever it can start: Android's own WebView, inside the page Muse builds round a widget, with the screen's outline and notch. Each picture is the Charm's whole 466 px screen, taken about half a second after the widget loads, once each animation that ends has come to rest. When the emulator cannot start, they say why and take the pictures in Chrome, in the kit's drawing of the Charm. `--emulator` insists on the emulator and `--chrome` on Chrome. The phone's frame, `--phone`, is drawn in Chrome alone, and so are the gallery's boards. Wherever they take the pictures, `shot` and `flow` fail when the widget throws, lets a promise fail, cannot load an image or file, or calls `console.error`, and they print the message; a `console.warn` prints as a warning.

## Working with your agent

Open the folder in any coding agent that reads `AGENTS.md` and ask for what you want, in your own words — for example, "a widget that shows my next three meetings". The agent reads [AGENTS.md](../AGENTS.md), loads the skills it needs, picks components from the codebook, and keeps running `check` and `shot` until every screen fits the Charm, reads at arm's length, and shows what you asked for. [AGENTS.md](../AGENTS.md#what-to-look-for-in-the-picture) has the full list it checks.

These are the skills it uses:

| Skill | What it covers |
|---|---|
| [build-widget](../skills/build-widget/SKILL.md) | The file, what Muse accepts, and what `check` enforces |
| [show](../skills/show/SKILL.md) | The codebook: each kind of information, and its support on voice, the Charm, and the phone |
| [design](../skills/design/SKILL.md) | The screen, color, type, touch, and motion |
| [state](../skills/state/SKILL.md) | Keeping state through taps, reloads, and Muse's turns |
| [deliver-to-muse](../skills/deliver-to-muse/SKILL.md) | Handing a widget to Muse and hearing back |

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
      [--emulator | --chrome]      on the Charm's emulator, the default when it can start, or in Chrome
charm-kit flow FILE.flow.json      play a conversation turn by turn: taps, saved state, a picture per step
      [-o DIR] [--phone]
      [--emulator | --chrome]
charm-kit gallery [-o DIR]         render the gallery boards as PNGs
charm-kit emulator FILE            run the widget on the Charm's emulator, and again on each save
charm-kit emulator stop            stop the Charm's emulator, which keeps running between commands
charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone over adb
```

There are no dependencies. `shot`, `flow` and `gallery` use Chrome or Chromium; set `CHROME` to pick one. The GIFs in the gallery need ffmpeg.
