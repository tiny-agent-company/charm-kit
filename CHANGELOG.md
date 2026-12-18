# Changelog

Charm Kit stays below 1.0.0 while it learns the Charm, so a minor version can change how a widget looks or builds. Each version is a tag and a GitHub release, published by `.github/workflows/release.yml` when the version bump merges.

## Unreleased

- AGENTS.md sends agents to the Charm's emulator for every picture: `shot` and `flow` take them there, an error stops the loop, and a picture taken in Chrome while the emulator can be set up does not count. `charm-kit emulator setup` now saves the device's snapshot with the emulator app in it, so every start has the app with no install or download.
- `charm-kit emulator setup` installs on a Mac everything the Charm's emulator needs and starts it once. The emulator app is no longer built by hand: CI builds and signs each version, publishes it as a release, and the kit downloads it the first time it is needed.
- `charm-kit shot` and `charm-kit flow` fail when the widget throws, lets a promise fail, cannot load an image or file, or calls `console.error`, and print the message; a `console.warn` prints as a warning. Chrome now hears an error the widget throws as it starts, which it missed before. The preview lists them too.
- `shot` no longer warns about a fill that covers the whole screen, such as the tint the sky face lays over itself for a storm: the screen's edge cuts its corners by design. A fill that reaches the corners without covering the screen still warns.
- `charm-kit shot` and `charm-kit flow` take their pictures on the Charm's emulator whenever it can start, in Android's own WebView inside the page Muse builds round a widget, and in Chrome when it cannot, saying why. `--emulator` or `--chrome` picks one. A picture on the emulator takes about half a second.
- The emulator app reloads the moment a page is written and reports what the page read back to the kit. A device with an older app gets the new one on its next picture. Rebuild it once: `cd emulator/android && ./gradlew assembleDebug`.
- The emulator starts from a snapshot of the booted device, in about 2 s where a boot took 14 s on an M5, and keeps running between commands. `charm-kit emulator stop` stops it. A second run opens no second window.

## 0.10.0

- `ck.dial(el, opts)` is one dial for every widget: a finger turning round the face steps a value, as a watch's crown or bezel does. Its path is `fit`, a circle that rounds into the screen's outline as it nears the edge, or a circle, rounded square, oval or the edge itself; it shows as a ring, a knob alone or nothing; it stops at ends that can move, runs past a turn with `laps`, each turn drawn inside the last, and on letting go stays, snaps to a step or glides back home. Only a touch within `zone` of its line turns it, and `showZone` draws that band.
- `ck.feel(kind)` plays the kit's buzz for each thing a dial does: a tick, a mark, a new turn and leaving it, an end, a settle and a return home, with ticks held to one every 40 ms and nothing on touch-down. A dial's `feel` option sets any of them for that dial alone, and 0 turns one off.
- `ck.carousel` takes `dial`: a finger round the screen steps through the cards as a swipe does, a card a step, settling on the nearest. `examples/carousel-dial.html`.
- The sky face and the ring clock turn on `ck.dial`. The sky keeps its feel: 12 hours a turn, a second turn inside the first, its own buzzes and its own unwind back to now.
- `examples/dial-lab.html` is a widget for tuning a dial on the Charm: turn to try it, tap to tune its options on a wheel, and the last card prints the `ck.dial` options that differ from the defaults. The README's new section "The dial lab" shows it.
- `charm-kit gallery` records a face live when its paused clock cannot (the sky's second turn holds its screenshots), and draws SVG lines without fades in recordings, whose fade after a long turn held them too. The sky's recording now runs its second turn.
- The sky face fills the whole screen with sky, with no horizon and no black band below it; the sun and moon fade in and out at the ends of their arc. Its dial reads as a 12-hour clock: 12 faint hour marks on the ring, the knob as the hour hand's tip, the hour beside the knob, and 12, 3, 6 and 9 fading in while a finger turns. A later day shows above the temperature, which now sits in the middle. Each hour ticks, firmer at 3, 6 and 9 and firmest at 12. Rain steps twenty times a second, so a storm over the whole face stays within the drawing budget.
- A dial's `mark(id)` can answer a buzz length in ms instead of true, so one step can be felt lighter or firmer than another.

## 0.9.1

- The rule `charm-kit muse` saves tells Muse to build each widget into a file and show it with `widget.create_html_file_widget` by its path. It no longer asks Muse to copy the built code into `widget.create_html_widget`, which garbled a 28 KB widget on 2026-12-16 so it showed black. Run `charm-kit muse` again, or say "Update Charm Kit", to save the new rule.

## 0.9.0

- The sky face's dial is a 12-hour clock with two turns: the knob starts at the time now, one turn looks 12 hours ahead and a second turn runs as an inner trail, with a firmer buzz at the lap. An hour on a later day says so ("8 am tomorrow"), and the dial still stops at the last hour Muse read.
- Faces redraw less: the kit's field glow (`ck-drift`, `ck-breathe`) and the sky face's clouds, fog, stars, rain and snow move in small steps instead of sixty times a second, and the sky's rain and snow are two sheets each instead of forty drops. At rest in fog the sky costs 10 ms of drawing a second where it cost 67, the timer 47 where it cost 121.
- `lib/smooth.mjs` measures what a widget costs to draw, at rest and while a finger turns it, from Chrome's own trace, and a test keeps the sky within its budget.

## 0.8.0

- `charm-kit connect` writes the Muse message for glance servers too (`show_glance`, then `glance_act` for each spoken change), says the key goes in Muse's own form when Muse asks for it, and prints the key for that form.
- The README describes serving glances from your MCP server, and the plan records the run on a Charm.
- The deliver-to-muse skill tells Muse how to show a glance from a connector (`show_glance`, then `glance_act` for each spoken change), and from a Muse space, through an action that returns the space's data as `ck.glance/1`.
- `docs/mcp-servers.md` shows an agent, such as Claude, Codex or Gemini, as a glance's store through `mcpStore` or `apiStore`. The kit adds no store per provider.
- `examples/glances/server.mjs` is a glance server you can run: an errands list in a file, shown with its as-of time and changed by voice through `glance_act`.
- `glance_act` says a change was kept, with its version, when the store kept it but the glance failed to draw, so the change isn't made twice.
- A glance's store can be your own HTTP API (`apiStore`) or another MCP server (`mcpStore`), such as one in front of Claude, Codex or Gemini. Each turns its answer into `ck.glance/1`, needs an https address off this computer, and leaves keys to the server that runs it.
- A server serves glances with a store behind them: `glanceTools` in `lib/glance-tools.mjs` gives `show_glance`, `glance_read` and `glance_act`, and `fileStore` keeps a glance's data in a JSON file for local work. A store returns `ck.glance/1`, so the glance draws the same whatever holds its data.
- A glance's data has one shape whatever store holds it, `ck.glance/1`: `{ version, asOf, ttl, data }`, checked by `lib/glance.mjs`. `ck.asOf(fn)` reads when a glance's data was read, labels it "As of 10:02", and dims the glance once its `ttl` has passed, so old data never reads as current.
- The README and the deliver-to-muse skill say the Charm shows one Muse thread at a time, picked on its own THREADS screen, and that a widget reaches the Charm only in that thread. They said the Charm shows the main chat; a Charm left on a side chat showed none of the widgets sent to the main chat. They also say a share from `charm-kit phone show` always lands in the main chat, a tap on the Charm stays in the thread it was made in, and a reminder lands in the thread it was set from without waking the Charm.
- Four clock faces, each its own example on ink: `clock-digits.html`, the default, `clock-blocks.html`, `clock-ring.html` and `clock-dial.html`. The day runs midnight to midnight. Each reads the device's time through `ck.clockTime(date, timeZone)`, or a city's time when the seed names one, and a time zone the device does not know falls back to its own. The show skill's faces table picks one by the ask.
- The ring clock turns like the sky dial: a touch picks the rider up where it is and moves nothing, and turning round the face moves it by the same angle, a quarter turn for six hours. In a phone's chat the drag stays on the face, and if a chat still takes it, the rider follows sideways moves.
- Six weather faces, each its own example on ink: `weather-now.html`, the default, `weather-rain.html`, `weather-week.html`, `weather-answer.html`, `weather-wind.html` and `weather-sky.html`. They read one shape through `ck.weather(seed)`, so Muse fills any of them from one read, and each hides what the source did not give: Muse's own weather has hours but not minutes, no gusts, and often two days, not five.
- The sky face draws the weather into the sky: rain, snow, fog, sailing clouds and a storm's flash, with stars that twinkle on clear nights. It turns as a 24-hour dial, midnight at the top and the knob at the time now. A touch anywhere picks the dial up where the knob is, and turning round the middle moves it by the same angle, from now to the last hour Muse read; let go and it unwinds back to now, the sky running back through the hours and the sun or moon setting behind the horizon. Hours already past drop off the dial. The knob shows only while the dial is in use, and the faint dotted ring stays as the hint. In a phone's chat the dial keeps the drag from the chat's scrolling; if a chat still takes it, the dial turns with sideways moves. The temperature and the sky in words sit faint above the horizon, under the sun's arc, with the hour's sticker centred in the black below; a tap switches the temperature between F and C. The moon is drawn at its phase for the night shown. Clouds are soft and grey with the weather, the sky greys for rain, storms and snow, and fog rolls in as a textured bank low on the horizon.
- `ck.needs(what)` is the one line a widget shows when Muse has no source for it: what is missing, and to add a connector that has it. It names no connector. Every weather face shows it when Muse leaves it unfilled.
- `ck.skyArt(kind)` draws an inked sky, and `ck.skyKind(words)` reads a source's words, such as "Light rain", as a kind of sky.
- AGENTS.md rule 7 reads Muse's own tools first, then a connector the person added, and says what has no source with `ck.needs`. The show skill gains "Faces": which weather face an ask picks, and the default.
- Ink, a new look: `class="ck ck-field ck-ink"` is true black, with a big number edged in ink on an orange plate. `ck-sticker` sets a word on paper, edged in ink, a little askew; `ck-piece` and `ck-plated` edge a shape in ink and set it on a plate; `ck-pop` with `ck.pop(el)` makes a piece spring and buzz when touched. `examples/glance.html` takes `field: 'ink'`.
- AGENTS.md rule 8 asks for one of the kit's looks, ink or a color field, where it asked for a color field. `check` takes ink as a look.
- The Charm's screen takes the shape set on a device with `examples/calibrate.html`: a superellipse with exponent 4.5, up from 4, and a notch 55 px wide, up from 54, with the box 0 px in. A field's outline, the preview's frame, the emulator, the edge and notch warnings in `shot`, and the gallery all use it, and `calibrate` starts from it.
- Every widget is held to the Charm's square: as tall as it is wide and never taller than 225 px, on the Charm, the phone and the computer. A taller widget scrolls inside the square instead of stretching Muse's frame, and its bottom edge fades, or a field's shades, while there is more below. The preview and the gallery scroll the same square.

## 0.7.1

- A big number (`ck-display`) stays on one line: when its text is wider than the screen, as "1:13 AM" was on a Charm, its type steps down until it fits, never below 24 px. A widget with one gets the fit from the build, even if its script calls nothing.
- The README lists only the asks seen drawing with the kit on a Charm, says the kit is early alpha, and shows its license, release and tests.

## 0.7.0

- `examples/timer.html` is the focus timer Muse built from the kit on a Charm: an ember field, an eyebrow, one big time, a status mark, a progress line and one wide button that reads Start, Pause, Resume or Start again. Holding the button for 3 s sets it back.
- `docs/screen.md` gains "The reference layout": where every part of that timer sits and how big it is, in CSS px. The design skill tells agents to lay full-screen widgets out the same way.
- `examples/calibrate.html` draws its outline again whenever the page changes size, so the emulator shows the line round the screen as the Charm does.
- The README gives the message that removes Charm Kit from Muse, ready to paste.

## 0.6.0

- The copy of the kit Muse sets up keeps itself current: once a day, the first `charm-kit build` moves it to the newest release, then builds with it. It follows releases, never work in progress on main, leaves a developer's own checkout and a copy with changes of its own alone, and a build goes on with the copy it has when GitHub cannot be reached. `charm-kit update` does it at once.
- Muse's copy of the kit includes `examples/`, so Muse can show an example as it is.
- `check` refuses a Charm widget whose `.ck` root has no field, and one whose own style sets the root's height, width, padding, margin or corners, so every widget fills the screen the way the timer does. A widget that is not on a field says why in a `<!-- ck-no-field: reason -->` comment. `examples/hello.html`, where an agent starts, now sits on a field.
- A deck's card follows the finger without dropping it, the card under it rises as it leaves, a quick flick is enough to move, and a card settles with a small bounce.
- The emulator draws on the Mac's GPU through ANGLE, so a deck swipe's median frame takes 20 ms where it took 34 ms in software, and it falls back to software drawing on a Mac that cannot boot on the GPU.
- The emulator's ask scene shows a voice icon whose rings pulse while Muse listens, so a recording shows the voice turn on the Charm.
- `docs/design-plan.md` sets out the next stage in five steps, starting with an emulator that matches the Charm.

## 0.5.0

- `ck-deck` shows a set to look through one card at a time: the next card's edge shows behind, a swipe moves on or back, a tap unfolds details. `examples/deck.html` shows the devices on a network. The codebook calls this kind `browse`.
- `charm-kit emulator FILE --ask "WORDS"` plays an ask spoken to the Charm before the widget, as the Charm shows one: a pill of dots listens, Muse works, and the widget arrives as an HTML card that opens on a tap. Each widget on the emulator keeps its own state.
- `charm-kit emulator FILE` runs a widget on an Android emulator shaped like the Charm, with Muse's page round it, and shows each save. A vibration lights the screen's edge, so a recording shows it.
- A field has a domed crystal over it: a thin shade runs all the way round the edge, a bright rim catches the light and a faint glint sits low; the top stays clear under the camera notch. Buttons over a field keep a fine rim.
- On the Charm every widget sits on a field picked by its subject, and a field fills the whole screen however short its content is.
- Muse's install rule covers every answer it shows on the Charm, spoken or typed, a plain question included. It shows the widget in the same voice turn before it answers, says what it shows rather than that it is showing it, and brings a widget it made earlier up to the current kit before showing it again.
- `ck.wave` shapes a vibration with any curve and `ck.rhythm` writes one as music, so a new haptic pattern is one formula or one line of notes. `examples/haptics.html` plays six on the Charm.
- `charm-kit muse` prints the message that sets Muse up to build Charm widgets in its own workspace. Day one now needs only a Charm and a Muse account: no computer, server or tunnel.
- The README opens with that path, and the install moves after it for building on your own computer.
- On the Charm a field takes the screen's own outline, a superellipse with exponent 4 measured on a Charm, so it fills the screen to its edge. A browser without `corner-shape` keeps the 28% round corner.
- `examples/calibrate.html` checks a field's outline, its inset and the camera notch against your own Charm with taps on the widget.
- The README's screen section and `gallery/screen.png` say that Muse draws the ring and no widget paints there.

## 0.4.1

- `charm-kit connect URL`: prints the message you paste into Muse to add your widget server, with the token in the address, and the rule Muse keeps for showing a widget when you ask for one. No connector form.
- `charm-kit serve --public-url URL` prints that message as it starts. With no `CHARM_KIT_TOKEN`, the server makes a token the first time and keeps it in `~/.config/charm-kit/token`, so it is always locked, a tunnel to your own computer included, and a restart keeps Muse's connector working.

## 0.4.0

- `charm-kit serve DIR|REPO`: your widgets as an MCP server Muse connects to, so a widget reaches the phone and the Charm with no cable. `list_widgets` names them, and `show_widget` returns the `html`, `display_text` and `fallback_text` that `widget.create_html_widget` takes, started in a named state or filled with data. A git repository is read at any branch, tag or commit, and fetched again so a push is live.
- The server prefers HTTPS: it serves its own certificate with `--cert` and `--key`, or runs behind a host's HTTPS with `--behind-https`, and speaks plain HTTP only on this computer. A network needs a token in `CHARM_KIT_TOKEN`.
- A widget's `<title>` names its card in Muse, and `<meta name="description">` is its fallback text.
- CI runs the tests on every push and pull request.

## 0.3.1

- The kit's own pictures meet its bar: `charm-kit gallery` reads every Charm frame on the screen `shot` draws and refuses to draw a board whose picture scrolls when it should not, or loses anything to the rounded edge or the camera notch. `npm test` runs the same check.
- `ck.more(rows)`: on the Charm, a list longer than the screen keeps the rows that fit and says the rest in one line, "and 2 more", where it used to scroll a cut row under the button.
- On the Charm a widget fills its box, and what is shorter than the box sits in the middle of it.
- A field fills Muse's 225 px box, 4 px in from the screen's edge, as on the Charm. The preview and the gallery drew it 8 px short at the bottom, which read as a dark bar.
- A product picture leaves room for its name, store and price, and a swiped card's picture is smaller, so a card and its button fit one screen.
- The examples fit one screen: a smaller dial on the clock, a smaller ring on the timer, shorter lines on the agent, and Cart in place of Check out beside Add.
- `AGENTS.md` and `CONTRIBUTING.md`: the kit is a framework and its own reference, removal is the work, show the data, what does not fit is one line, decide by the picture.

## 0.3.0

- Widgets act by voice: numbered rows, one line saying what to say, and a `fallback_text` that reads the rows aloud with prices in words. The contract says Muse's options row is drawn in Muse's own style and takes the Charm's screen, so a widget's actions are spoken.
- The product list example has two layouts chosen by its width: photo cards in a row that scrolls sideways on the phone, and numbered rows with the price under the name on the Charm.
- On the Charm the screen is the card: an edge to edge box draws no square frame, and its row lines stop where the corners curve.
- `shot` warns when the Charm's rounded edge or camera notch hides text, a line or a fill in what shows. A row a list scrolls half off the screen, or into the bottom corners, is read once it scrolls in.
- Every widget sets a `system-ui` font, so Muse on the Mac no longer draws it in a serif.
- Two buttons in a bar share a row when both fit, and stack when they don't, so the second no longer runs into the corner.
- The contract lists the four fields `widget.create_html_widget` takes, `display_text` and `present_now` among them.

## 0.2.0

- The kit draws the Charm at its measured size: a 233 by 233 CSS px screen and a 225 px widget box that scrolls inside, read on the device with `examples/probe.html`. It drew 300 px before.
- The Charm spacing keys on the widget's own width, so it switches on by itself on the device. It used to run only in the preview.
- On the Charm a button bar stays pinned at the bottom while the rest scrolls, and an edge to edge box starts its first line below the camera notch.
- The preview, `shot` and the gallery scroll a Charm widget inside its 225 px box, as the device does.
- The build keeps a rule whose selector names a class inside `:not()`.
- The README shows the screen's numbers as a table and one large diagram, and the gallery boards use larger type.

## 0.1.0

The first tagged version: components, the codebook, the rules and skills for coding agents, the `charm-kit` command, and the probe.
