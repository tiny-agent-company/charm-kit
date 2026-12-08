# Design plan

Charm Kit works end to end: an agent writes a widget, the kit checks and builds it, and Muse shows it on the Charm, by voice or by tap. This plan covers the next stage: widgets that look right, that a company can adopt in its own brand, and that the data and the tools behind an ask draw, not a fixed template.

It has three goals:

1. **The visual design is clean and consistent.** One type scale, one spacing scale and a small set of primitives, each with its states.
2. **A company adopts it with little work.** It writes a theme once, returns data from its MCP tools, and its widgets show in its brand.
3. **Data and tools drive the widget.** A tool returns a short spec instead of HTML, an action names a tool call, and one widget can draw on several connectors.

## How work lands

Design work goes into the `design` branch, never straight into `main`. Each change is its own pull request into `design`, and it shows the result: the emulator before and after, and the real Charm for anything visible. `design` goes into `main` only when the maintainer has checked the whole of it and says to merge.

## Stage 1: the emulator matches the Charm

The emulator is the picture every later stage is judged by, and today it can differ from the real Charm: the Charm draws more smoothly, with richer colour, than the emulator shows. So this comes first.

- Measure the differences on one set of widgets, shown on the Charm and on the emulator: colour, gradients, type rendering, blur, the screen's edge and notch, animation and frame rate.
- Fix each difference in the emulator, or record it in `skills/build-widget/references/quirks.md` when the emulator cannot match it.
- Add a check that compares the emulator's frame with a reference photo of the Charm for each component.
- Find out what a widget can do inside Muse on the Charm: whether it can fetch data, and whether a tap can send something back to Muse. Stage 4 depends on the answer.

**Done when:** the gallery's widgets look the same on the emulator and on the Charm, side by side.

## Stage 2: design rules and primitives

- One type scale, one spacing scale and the fields, written down in `docs/screen.md` and enforced by `charm-kit check`.
- About eight primitives that cover what widgets show: card, deck, list, number, progress, status, image and chart. Each has its tapped, loading, empty and error states.
- Each existing component either becomes one of the primitives or is removed.
- The gallery is the review page: every primitive in every state on the Charm's screen.

**Done when:** every example widget is built from the primitives alone and passes the gallery check.

## Stage 3: the spec

- A tool returns a spec, such as `{ kind: "deck", items: [...], actions: [...] }`, and the kit draws it. A company returns data and writes no HTML.
- `charm-kit bundle` becomes a helper a server imports: `widget(spec)` returns what Muse shows.
- Drawing joins the primitives: a chart, a map or a sketch that a spec names like any other kind.
- The first company to adopt the kit moves its widgets onto the spec, as the worked example in `docs/mcp-servers.md`.

**Done when:** a server shows a deck, a list and a chart from specs alone.

## Stage 4: themes

- A theme file holds a company's colours, field, logo, fonts and the tone of the spoken lines. Every widget the company shows takes it on.
- `charm-kit gallery --theme FILE` shows every primitive in that brand.

**Done when:** one company's widgets show in its own brand with no change to its specs.

## Stage 5: actions and several connectors

- An action names a spoken phrase or a tap, a tool, a connector and arguments. Muse runs the call. This generalises the `rows` a server returns today, which turn "add 1" into an item.
- One widget can draw on several connectors: Muse calls the tools it needs and fills one spec.
- What a tap can do depends on the Stage 1 answer about Muse. If a tap cannot reach Muse, every action is spoken.

**Done when:** one widget fills from two connectors, and a spoken action and a tap action each run a tool.
