# Components

The building blocks, the words the kit uses, the examples to copy, the field colors and the gallery that draws them all.

## A few words you'll see

We use a few terms throughout. Here they are, in plain language:

- **Widget**: one small HTML file. Muse draws it in the chat, on your phone, and on the Charm.
- **State**: what the widget remembers, like which items you tapped. Muse saves it and can read it.
- **Turn**: each time Muse answers. A widget can't change once it's in the chat, so the next turn draws a fresh one.
- **Seed**: the state a fresh widget starts from.
- **Codebook**: a table that shows which component to use for which kind of information, so every widget reads the same way.
- **Field**: a full-screen color behind a widget. It can also move, slowly.

## What you can build

![What you can build: a clock, a timer, breathing, an agent's question, a glance and a cart](../gallery/examples.png)

The easiest way to start is to copy an example and make it your own:

| Example | Shows |
|---|---|
| `clock.html` | A world clock that ticks with `ck.tick`; the city's time zone comes from the seed |
| `timer.html` | A focus timer, the reference layout: one wide button starts, pauses and resumes it, and holding it 3 s resets it; the end time is saved, so a new turn keeps counting |
| `breathe.html` | Box breathing: a CSS orb, with the words kept in time by the clock |
| `agent.html` | An agent's steps by status mark, then a question; the tap is saved for the agent's next turn |
| `glance.html` | One label, one big value, one line, and an optional trend: weather, steps, the next meeting |
| `weather-now.html` | The weather now, on ink: the temperature, the sky drawn beside it, and a line that turns to the day's high and low. The default weather face |
| `weather-rain.html` | When rain starts, with a bar for each hour's chance |
| `weather-week.html` | A row a day, each with its range on one scale; it shows the days Muse has |
| `weather-answer.html` | A weather question answered in one word, with why and the hours behind it |
| `weather-wind.html` | The wind's speed and an arrow to where it blows; gusts only when the source has them |
| `clock-digits.html` | The hour over the minute on ink, one solid and one hollow, with the sky's glow under them. The default clock face |
| `clock-blocks.html` | The day, midnight to midnight, as 24 blocks: gone, now and to come. A tap names an hour |
| `clock-ring.html` | The screen's edge is the day, drawn as far as it has gone. A touch picks the rider up where it is, and turning round the face moves it to any time; in a phone's chat the drag stays on the face |
| `clock-dial.html` | Hands, with the marks along the screen's own outline; hold for the date |
| `weather-sky.html` | The sky now, filling the face with no horizon, from the clock and the day's sunrise and sunset, with the weather in it: rain, snow, fog, clouds and storms. The temperature and the sky in words sit faint in the middle, and a tap switches F and C. The moon shows its phase. The dial is a 12-hour clock with faint hour marks, picked up where its knob is: turn round the face to look ahead, the hour beside the knob and 12, 3, 6 and 9 showing, a tick each hour and firmer at 3, 6, 9 and 12; a second turn runs inside the first; let go and it unwinds back to now |
| `shop.html` | A shopping flow: browse, a cart that scrolls when it runs long, done |
| `product-list.html` | A list your agent fills in with live results every turn; opencommerce ships it as is |
| `hello.html` | The smallest useful widget. Copy it to start |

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
| `which` | `ck-carousel` | A set to choose from; can move by itself until touched. With `dial`, a finger round the screen steps through it too. `examples/carousel-dial.html` |
| `browse` | `ck-deck` | A set to look through one card at a time: swipe to move, tap to unfold details. `examples/deck.html` |
| `turn` | `ck.dial` | A value set by turning a finger round the face, as a watch's crown or bezel. A circle that rounds into the screen's outline near the edge; shown as a ring, a knob or nothing; it can stop at set ends and run past a turn, each turn drawn inside the last. Tune it on the Charm with `examples/dial-lab.html`. `examples/dial.html` |
| `list` | `ck-rows` | A set to review, such as a cart |
| `change` | `ck-spark` | One measure over time, word-sized |
| `status` | `ck-mark` | Where a task stands, read by shape |
| `approve` | `ck-amount`, `ck-rows`, `ck-btn` | One action waiting for the user's yes |
| `done` | `ck-done` | A finished action |

A dial buzzes as a watch's crown does: `ck.feel(kind)` plays the kit's buzz for a tick, a mark, a new turn, an end, a settle or a return home, at most one tick every 40 ms, and a dial's `feel` option sets any of them for that dial alone. The dial lab tries each on the Charm and prints the options that match.

`examples/shop.html` uses several of these in one flow across Muse's turns: browse, check out, done.

![A flow across turns, step by step](../gallery/flow.png)

On the Charm, a cart longer than the screen keeps the rows that fit and says the rest in one line: call `ck.more(rows)` once the rows are drawn, and it adds "and 2 more". In the animation below, the gray dot is a finger, drawn as Android's Show taps option draws it.

<img src="../gallery/touch.gif" width="939" alt="Touch: a finger buys from a cart, swipes a carousel and adds, and answers an agent">

## Looks

Every Charm widget wears one look. Ink is `ck-field ck-ink`: true black, the big number edged in ink on an orange plate, and `ck-sticker`, `ck-piece`, `ck-plated` and `ck-pop` for words and shapes drawn the same way.

To add color instead, put `ck-field` on the widget and pick one: `ck-sea`, `ck-moss`, `ck-ember`, `ck-night`, `ck-dusk`, or `ck-sun`. Text, rows, and buttons turn to glass over it. Add `ck-drift` or `ck-breathe` for slow motion. The motion stops if someone has asked for reduced motion.

![Looks: ink and six colors](../gallery/fields.png)

## The gallery

Every picture here is made from the real components, so it shows you exactly what a widget looks like. If you change something, `charm-kit gallery` draws them all again.

| Board | Shows |
|---|---|
| [codebook](../gallery/codebook.png) | Each kind of information and its component |
| [examples](../gallery/examples.png) | What you can build: clock, timer, breathing, agent, glance, cart |
| [fields](../gallery/fields.png) | Ink and the six field colors |
| [weather](../gallery/weather.png) | The six weather faces |
| [clocks](../gallery/clocks.png) | The four clock faces |
| [charm](../gallery/charm.gif) | The timer, the weather and a network, fields drifting (needs ffmpeg) |
| [touch](../gallery/touch.gif) | A finger scrolls, swipes and taps, as a GIF (needs ffmpeg) |
| [flow](../gallery/flow.png) | One flow across turns, step by step |
| [states](../gallery/states.png) | Loading, empty, an older turn beside the newer one |
| [widths](../gallery/widths.png) | One widget on the Charm and in the phone app |
| [screen](../gallery/screen.png) | One Charm, large: the screen, the widget box and the clear space |
| [spec](../gallery/spec.png) | The screen, touch targets, color tokens, type and marks |
