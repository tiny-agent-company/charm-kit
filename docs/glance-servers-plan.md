# Glance servers plan

Charm Kit builds MCP connectors that serve glances. A glance is a widget Muse shows on the Charm and in the Muse app, static or with live data. The connector holds or fetches the data, fills a glance checked by the kit, and returns it finished. Muse passes it to the Charm in a chat turn.

This plan sets out the layers and the one contract they share. All seven steps below are built, and a glance served this way ran on a Charm on 2026-12-15. It extends [Stage 3 and Stage 5 of the design plan](design-plan.md): a tool returns data and the kit draws it, and a tap becomes a tool call.

## Why connectors, measured on a Charm

Tests on a Charm and a Pixel 9, 2026-12-11 and 2026-12-12:

- A widget has no network. Nothing pushes into a widget already on screen, and nothing wakes a sleeping Charm: a notice sent to a dark Charm timed out.
- A connector is the only way data from outside Muse reaches the Charm. Muse calls it in a chat turn and shows what it returns.
- A Muse space can't call a custom connector. Its build refused one: `capabilities.connectors[].connector must be a simple connector name`. A connector can't reach a space either.
- A tap in a chat widget on the Charm saves nothing. A tap inside a space opened on the Charm saved to the space's storage.
- Muse shows a widget in the thread the turn ran in, and can't tell which thread the Charm has open.

Muse can change any of this. Each layer below keeps one part of it, so a change lands in one place.

## The layers

```text
 Muse, in any thread, by voice or typed
   │  calls a tool in a chat turn
   ▼
 Your MCP connector, built with Charm Kit
   │  show_glance · glance_read · glance_act
   │  returns a finished, checked glance
   ▼
 Store adapter, swappable
   your own MCP or API · Claude · Codex · Gemini · a Muse space (wired from Muse's side)
```

| Layer | What it is | Today |
|---|---|---|
| Glance | The HTML kit: components, `charm-kit build`, the screen, haptics | Built |
| Server library | Adds glance tools to any MCP server, fills and checks a glance, returns it ready for `widget.create_html_widget` | Built: `lib/glance-tools.mjs` on top of `lib/widget-tools.mjs` |
| State contract | `ck.glance/1`, below | Built: `lib/glance.mjs` and `ck.asOf` |
| Store adapters | Where a glance's data lives: MCP or API only | Built: `lib/stores/` (file, API, MCP) |
| Muse instructions | Which tool to call, which thread a glance lands in | Built: the deliver-to-muse skill |

## The contract: `ck.glance/1`

Every store answers in one shape:

```json
{ "schema": "ck.glance/1", "version": 7, "asOf": "2026-12-15T10:02:00Z", "ttl": 300, "data": { } }
```

- `version` rises with every change, so an older glance can tell it is stale.
- `asOf` is when the data was read. `ttl` is how many seconds it stays fresh. A glance shows its as-of time and dims once `asOf + ttl` has passed, through `ck.asOf`.
- `data` is whatever the glance draws. A glance reads it as its seed, as it reads `CK_SEED` today.

## The tools a connector serves

| Tool | Does |
|---|---|
| `show_glance(name, args)` | Reads the store, fills the glance, returns `{ html, display_text, fallback_text }` for `widget.create_html_widget` |
| `glance_read(name, args)` | Returns the `ck.glance/1` state alone, for an agent that draws itself |
| `glance_act(name, action, args)` | Applies a change and returns the new state. A tap reaches it through Muse as a message, since a tap in a chat widget on the Charm saves nothing. |

`show_widget` and `list_widgets` keep working. `show_glance` is `show_widget` with a store behind it.

## Store adapters

Stores are for agents, so an adapter speaks MCP or an HTTP API. There is no direct database adapter: a database sits behind your own API.

| Adapter | Reads and acts through |
|---|---|
| Your own MCP | Tools on another MCP server |
| Your own API | HTTP calls you name in a small config |
| Claude, Codex, Gemini | The agent's own MCP server or API, through the two adapters above |
| A file | Local development and tests only |
| A Muse space | Wired from Muse's side, not inside the connector: Muse reads the space's state action and passes it as the seed. A space is the one store where a tap on the Charm saves directly. |

## Who uses it

The errands example in `examples/glances/` is the worked example. A product's glances, such as a cart or an order tracker, live in that product's own repo, and nothing product-specific lands in Charm Kit.

## Order of work

Each step is its own pull request, and each shows the result on the Charm.

1. **Two tests on the Charm.** A glance served by a connector tool shows on the Charm in its thread. A tap comes back through Muse and reaches `glance_act`.
2. **`ck.glance/1` and `ck.asOf`.** The contract, the freshness helper, and a test that a stale glance dims.
3. **The server library.** `show_glance`, `glance_read` and `glance_act` on top of `widget-tools`, with the file adapter.
4. **The API and MCP adapters.**
5. **A worked example in the kit**: an errands glance server, with no product behind it.
6. **Agents as stores**, as docs: Claude, Codex or Gemini keep a glance's data behind an MCP server or API, and `mcpStore` or `apiStore` reads it. No store per provider.
7. **A Muse space as a store**, as instructions in the deliver-to-muse skill: Muse reads the space's state action and seeds the glance with it.

**Done when:** a glance served by a connector shows on the Charm with its as-of time, and a spoken change comes back through `glance_act` and shows in the next glance.

**Done on 2026-12-15.** The errands example, served over HTTPS and added to Muse as a connector, showed on the phone and on the Charm with its as-of time. "Add stamps" and "1 is done", typed and then spoken on the Charm, each reached `glance_act`, and the next glance showed the change. Two things to know from that run: Muse keeps the server's key in its own form rather than in the address, and Muse asks the person to approve each call to a custom server unless they choose to always allow it.
