# Any builder, shown on the Charm

Settled with Valentino on 2026-12-07. Where Charm Kit is going: you say what you want to any agent, and it shows up on your Charm, built well, with no phone or computer in the loop. The phone and computer stay as the fallback until the kit is reachable from Muse.

## Two jobs, kept apart

- **Building** a widget can be done by any agent.
- **Showing** it on the Charm is done by Muse alone.

Charm Kit sits between them as a set of tools. It stores nothing, remembers nothing and never sees personal data.

## The tools

The same code the command line runs today, offered as a tool server (`charm-kit serve`):

| Tool | What it does |
|---|---|
| `guide` | The rules, the routing rule below, and the components that fit an ask |
| `codebook` | Which component shows which kind of information |
| `check` | Muse's rules and the known quirks, with the line and the fix for each problem |
| `build` | The one line Muse renders |

A later `compose` does check and build in one call, so a builder makes one round trip, not three.

Each builder reaches the tools the way it already works:

| Builder | How |
|---|---|
| A coding agent in a repo | `AGENTS.md`, the skills, the `charm-kit` command |
| Any agent that takes MCP tool servers, Muse included | `charm-kit serve` |
| Anything that makes web requests | the same server over HTTP |

## Getting the widget onto the Charm

No handoff and no storage. Two ways, both inside one conversation:

1. **Muse builds.** It calls the tools and renders the result.
2. **Muse hands the work to a connected agent** (Claude Code, Codex, Grok, ChatGPT, or any MCP tool server or connector) and renders what comes back.

## The routing rule, given to Muse by `guide`

1. Look at your own connections. If a coding agent is connected and the person asked for it, or the widget is big, hand it the work.
2. The first time, ask the person which connected agent to use. Remember their choice yourself; the kit stores nothing.
3. Send that agent the brief the kit gives you: the ask, and "use Charm Kit's tools, or AGENTS.md in a repo".
4. Run `check` yourself on whatever comes back. Nothing reaches the Charm unchecked.
5. With nothing connected, build it yourself.

## Generative interfaces

Muse makes a fresh interface for each ask, and it stays good because the kit makes the good answer the easy one.

- **Components first.** Pick and fill the kit's components. Free-form HTML only where they don't reach.
- **The codebook decides the form.** Name the kind of information; the codebook picks the component. Different asks look like one family.
- **Two kinds of drawing.** Data shown beautifully (your week, your spending, a delivery), which the codebook and the check can judge. And **ambient**, a new codebook kind: a few shapes, the kit's palette, the safe area, motion that settles, a small size budget. Open-ended art waits until there is a way to judge it.

## Open

- **Reaching Muse.** Muse calls only servers it can reach, which today means a public address. Until that is settled, `charm-kit serve` runs for local agents over stdio, and the phone and computer stay the way in.

## Build order

1. `charm-kit serve` over stdio with the four tools. Local agents use it at once.
2. `compose`: check and build in one call.
3. The routing rule and the brief in `guide`.
4. The `ambient` kind in the codebook, with an example.
5. HTTP, once reaching Muse is settled.

Alongside all of it, opencommerce builds its Charm views with the kit in its own repo and tests them with `charm-kit flow`. Every gap it finds becomes a general fix here.
