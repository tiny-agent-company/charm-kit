# Charm Kit: what every agent reads first

Charm Kit helps you build widgets for the Meta Muse Charm. The Charm shows one of Muse's threads at a time, and a widget is an HTML fragment Muse renders inside a thread. It reaches the Charm only in the thread the Charm has open. Read this file before any skill. It holds the rules for every task; each job has a skill under `skills/`, loaded when the task needs it.

## The bar

"Simplify, then add lightness." Colin Chapman. The Charm is a 233 px screen in someone's hand. Every element earns its place, and when two can be one, they are one.

- **Beauty and use are one test.** "Things that are good to look at, and bad to be used, should not exist" (Munari), and the reverse holds too.
- **Playful by design.** "Play is the highest form of research." A widget answers the hand at once: it moves under the thumb, settles, and can always be undone. The fun is in how it answers, never in decoration.
- **Keep talking.** Voice is the first way in and the first way out. The screen supports what Muse says; it never repeats it.
- **Never go quiet.** When something waits on the person, the widget says so in one line, with the one thing to do.
- **Removal is the work.** "Complicating is easy, simplifying is hard" (Munari). Before adding a part, take one away: a label a word already gives, a repeated unit, a border, a decoration.
- **Show the data.** "Above all else show the data" (Tufte). Every mark on the screen is information, a label for it, or the ground.
- **What does not fit is one line.** Past what the screen holds, the rest is "and 2 more" (`ck.more`). It is never squeezed smaller and never scrolled under a button; the person asks for it.
- **Decide by the picture.** A choice is settled on the running widget, not in argument (Kocienda, *Creative Selection*): `shot` it, look at it, then decide.
- **The kit is a framework, and its own reference.** It holds the tools and components for building Charm widgets, and examples that show how to use them, never a finished product. Every Charm picture in its gallery passes the checks a builder's widget passes, and `charm-kit gallery` refuses to draw a board that does not. A person looks at every picture before a release.

Sources: [.maintainers/sources/quotes.md](.maintainers/sources/quotes.md).

## The loop

1. Start from `examples/hello.html`. Put `<!-- charm-kit -->` where the kit goes.
2. Decide what kind of information the screen carries, and pick its component from [skills/show](skills/show/SKILL.md). Never draw from memory.
3. `charm-kit check widget.html` until it reports no errors.
4. `charm-kit shot widget.html` and look at the picture, using the list below. `charm-kit preview widget.html` to tap through it. `shot` fails when the widget throws or logs an error, and prints it: fix it before you look.
5. If the widget is one turn of a longer conversation, write a `.flow.json` that taps through it and the widgets around it, and run `charm-kit flow` until every step passes and every picture passes the list below.
6. `charm-kit build widget.html > widget.txt`, then follow [skills/deliver-to-muse](skills/deliver-to-muse/SKILL.md).
7. If your agent fills the widget in every turn, give it slots and hand your MCP server `charm-kit template widget.html` instead. [skills/build-widget](skills/build-widget/SKILL.md) has the how.

## Where the pictures come from

`shot` and `flow` take their pictures on the Charm's emulator: the Charm's screen, its outline and notch, in Android's WebView, as Muse shows a widget. Run `charm-kit emulator setup` once on a Mac; after that the emulator starts in about 2 s and stays running between commands. Each command's first line says where it took the pictures. When it says Chrome because the emulator could not start, run `charm-kit emulator setup` and take them again before you claim the widget is done; `--chrome` is for a machine with no emulator, and `--phone` is drawn in Chrome alone. The emulator is not the Charm: it matches its looks, not its speed, and only the Charm shows how Muse's thread treats a widget.

## What to look for in the picture

A widget is done when every screen it can show passes all of these. Say which screens you looked at.

- **Fits.** Nothing is cut off on the Charm's 225 px widget, and nothing sits in the corners or under the camera notch. The main action shows without scrolling. A list longer than the screen keeps the rows that fit and says the rest with `ck.more(rows)`, "and 2 more". The kit holds every widget to the Charm's square, at most 225 px tall on every screen, so what is taller scrolls inside it. A widget that scrolls does so on purpose, and its buttons stay reachable. `shot` takes such a widget from the top, then again from the bottom, so look at both. `shot` also warns when the Charm's rounded edge or camera notch hides text, a line or a fill: move it in or drop it until the warning is gone.
- **Reads.** Text uses the kit's four sizes, never smaller than `ck-cue`'s 13 px, and no line runs past the edge or into the next.
- **Complete.** Every state the widget can be in is drawn, not just the first: empty, chosen, waiting on the person, done. List them in `widget.states.json` next to the widget, and `shot` takes one picture of each.
- **Honest.** Photos load. Every status reads by its shape with the color off. A screen that waits on the person says so in one line, with the one thing to do.
- **Asked for.** It shows what the person asked for, and nothing they didn't.

## Rules for every task

1. **Only what Muse accepts.** No network, no storage, no `<form>`, no `$` in code. [skills/build-widget](skills/build-widget/SKILL.md) has the list, and `check` enforces it.
2. **State is the truth.** Every screen is drawn from one state object, saved through `ck.set`. A tap changes the widget and nothing else, and on the Charm the change lasts only while the widget is open. Anything that has to happen or last goes through Muse, in the person's words: number the rows they act on and let them say "add 2" ([state](skills/state/SKILL.md), "On the Charm").
3. **Show by the codebook.** The kind of information picks the component. A new kind is added to the codebook before any widget shows it.
4. **Shape first, color second.** Every status reads by its shape alone. Color repeats it and never carries it.
5. **Each widget stands alone.** Muse renders a new widget every turn. Seeded with any state, a widget draws the right screen at once.
6. **Look before you claim.** Never say a widget works until you have seen its screenshot, and say where it was seen: the emulator, Chrome, the preview, a phone, or the Charm. A widget missing from the Charm is first a question of thread: check which thread the Charm has open ([deliver-to-muse](skills/deliver-to-muse/SKILL.md), "Which thread the Charm shows").
7. **Live data is read, never made up.** Fill a widget's values from a tool or connector you called this turn, and show the time you read them ("As of 9:12 pm"). Read Muse's own tools first, then a connector the person added. A value you have no source for stays blank, and a widget with nothing to show says so with `ck.needs`: one line naming the kind of data and asking for a connector that has it, never naming a connector.
8. **On the Charm, a widget wears one of the kit's looks, never its own.** Ink, `class="ck ck-field ck-ink"`: true black, every piece edged in ink on a hard shadow plate, one orange signal. Or a color field picked by its subject, `class="ck ck-field ck-sea"` ([design](skills/design/SKILL.md)). A list of products with pictures is the one exception.
9. **Show a built widget from its file.** Build it with `-o` into a file and call `widget.create_html_file_widget` with that path. Never copy built code into a message or a tool call: a 28 KB copy came out garbled on 2026-12-16 and the widget showed black.

## Skills

| Skill | Load when you |
|---|---|
| [build-widget](skills/build-widget/SKILL.md) | write or change any widget |
| [show](skills/show/SKILL.md) | decide what a screen shows, or pick a component |
| [design](skills/design/SKILL.md) | choose sizes, colors, type, motion or marks, or add a component |
| [state](skills/state/SKILL.md) | keep anything across taps, turns or reloads |
| [deliver-to-muse](skills/deliver-to-muse/SKILL.md) | hand a widget to Muse, or read back what happened |

## Measuring and deciding

- A claim about the Charm says what it was measured on and how many times.
- A design turned down is written down with why, beside the one chosen, in [.maintainers/DECISIONS.md](.maintainers/DECISIONS.md), dated, in the same change that makes it.
- A new quirk of Muse or the Charm goes into [skills/build-widget/references/quirks.md](skills/build-widget/references/quirks.md) with what you saw and the way around it.

## Writing

Short sentences, one idea each. No em dashes. No hedging on what always happens. Name a thing by what it is.
