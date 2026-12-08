# Contributing to Charm Kit

Thank you for helping. Charm Kit is young, so a maintainer reviews every change, however small. That keeps every agent that reads the kit reading something true.

## One rule first

A change has to help any widget, not one project's. If you found it while building your own widget, fix the general case in the kit and show it with a generic example. Your project then uses the kit like everyone else. We hold our own projects to this too.

## The kit is a framework

Charm Kit holds tools and components for building Charm widgets, and examples that show how to use them. A finished product, such as one company's product list or one app's screen, lives in that product's own repository and builds on the kit like anyone else's.

**The kit names no product.** Its code, examples and tests never name, import or special-case a product, a company or a service, ours included. A tool works the same for every widget and every server, and a product that uses the kit keeps its own widgets in its own repository. The one place a product appears is the "Who uses it" table in the README.

The kit is also the reference every builder copies, so it meets its own bar first. `AGENTS.md`, "The bar", has the rules: removal is the work, show the data, what does not fit is one line, decide by the picture. `charm-kit gallery` refuses a board whose Charm picture scrolls when it should not, or loses anything to the rounded edge or the camera notch, and `npm test` runs that check.

## What you can add

Pick the smallest kind that holds your change. Each lives in one place and needs one kind of proof.

| You found or made | It goes in | It needs |
|---|---|---|
| A **quirk or a measurement**: "Muse drops X", "the screen is Y px" | one line in `skills/build-widget/references/quirks.md` | how to see it again, the date, and the device and app version |
| An **example widget**: a clock, a game, a tool's screen | one file in `examples/` | `charm-kit check` passes, a frame in a gallery board, and nothing personal in it |
| A **skill**: a new job agents can do, such as "build a timer" | one folder in `skills/` | when to use it in the first lines, and an agent can follow it without asking you anything |
| A **component**: a new piece of `kit.css` or `kit.js` | the kit, plus a codebook row and the gallery | it shows a kind of information the codebook lacks, it meets the bar in `AGENTS.md`, and the gallery shows it |
| A **fix** to the tools or the kit | where the bug is | a test that fails before the fix and passes after |

Not sure which? Open an issue first. We would rather talk for five minutes than ask you to redo a pull request.

## Every pull request

1. `npm test` passes, and `charm-kit check` passes on every example.
2. If anything changes how a widget looks, run `charm-kit gallery`, look at every picture it draws, and commit them. The pull request shows the before and after.
3. One change per pull request. A new component and a new example are two.
4. Write for someone who has never seen the Charm: short sentences, exact terms, no hedging. `AGENTS.md`, "Writing", has the rules.
5. No personal data, no real names or addresses in examples, and no keys or tokens anywhere.

## What we won't take

- Code that talks to the network or stores data from inside a widget. Muse doesn't allow either.
- A component that only restyles an existing one. Change the existing one instead.
- Anything that copies Meta's own apps or art.

## Building on the kit privately

You don't have to give your screens back. A team can keep its own components beside the kit, in a `kit-extra.css` and `kit-extra.js` of its own, and build any experience on top. When one of them would help everyone, open a pull request for it. We do the same: our own Charm work depends on Charm Kit and never forks it.

## Code of conduct

Be kind, assume good intent, and keep reviews about the work.
