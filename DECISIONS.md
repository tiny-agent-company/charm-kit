# Decisions

Every choice that shapes Charm Kit, dated, with what was turned down and why. Newest first.

| Date | Chosen | Turned down | Why |
|---|---|---|---|
| 2026-12-07 | Agent-facing rules as Agent Skills: a short `AGENTS.md` and one `skills/<job>/SKILL.md` per job | One long docs folder | Claude Code, Codex and other agents already load skills by name and description, so the rules reach the agent without a developer pointing at them |
| 2026-12-07 | A codebook picks the component from the kind of information, with a column for voice, the Charm and the phone | A plain list of components | A list lets each agent invent its own screens; a codebook makes every widget read the same way, adapted from openagent's `show` skill |
| 2026-12-07 | Status read by shape first, color second | Color-coded status | A dim OLED in daylight and a colorblind person both lose color |
| 2026-12-07 | Node, with no dependencies, run with `npx charm-kit` | Python; no tool at all, only a preview page | Widgets are HTML and JavaScript, so one language covers the tools, the components and the syntax check; `npx` is how web developers and their agents already run tools; without a command, an agent has no check to run |
| 2026-12-07 | Everything runs on the developer's computer; the developer hands the built widget to their own Muse | A public URL Muse fetches; a private GitHub repo read through GitHub's MCP server | A public URL reaches people before the developer is done; the GitHub route needs a second account and a connector in Muse |
| 2026-12-07 | Works with only a Charm and a Muse account; an Android phone over adb is an optional shortcut | Requiring a phone, a tunnel or a connector | Most developers have none of these |
| 2026-12-07 | Stays local and unpublished until its author says so | Publishing now | The kit is young |
