# Decisions

Every choice that shapes Charm Kit, dated, with what was turned down and why. Newest first.

| Date | Chosen | Turned down | Why |
|---|---|---|---|
| 2026-12-07 | The build only brings in the kit CSS and JS a widget uses | Always inline the whole kit | An agent writes a live widget out every turn; the whole kit made opencommerce's list 15 KB where the hand-written one was 4 KB. The catch: class names have to be written out in full, and `check` warns when they aren't |
| 2026-12-07 | Slots (`{{x}}`, `ck-each`, `ck-if`) plus `charm-kit template`, which writes into a skill between markers with a hash | A separate templating library; copying the widget into the skill by hand | No dependencies, the preview and the phone run the same file the agent copies, and the hash lets the skill's repo test for hand edits without needing the kit installed |
| 2026-12-07 | opencommerce's product list lives in the kit as `examples/product-list.html` and is the reference app | Keeping it only in opencommerce's repo | Building our real widget with the kit is how the kit finds its gaps; it's a plain product list, nothing private |
| 2026-12-07 | A general kit for any agent or tool that draws on the Charm; shopping is one set of examples | A kit for agentic commerce only | Clocks, timers, agent questions and glances need the same screen, state and rules; opencommerce's Charm work becomes one user of the kit |
| 2026-12-07 | Private teams keep their own components outside the kit and depend on it, never fork it; a component moves upstream once it has proven itself | Everything in the kit; forks per team | Teams move fast on their own screens, and the shared kit stays small and reviewed. opencommerce for the Charm lives this way |
| 2026-12-07 | Every contribution gets a maintainer's review, components and one-line quirks alike | Landing examples, skills and quirks on a passing check alone | The kit is young, and a wrong quirk or a sloppy example misleads every agent that reads it |
| 2026-12-07 | MIT, with a note that Meta, Muse and Charm are Meta's names | Apache 2.0; no license yet | MIT is the shortest license people already trust; the names are not ours to license |
| 2026-12-07 | Color fields with slow ambient motion, as tokens the components already read | Black only; free-form gradients per widget | Color carries mood and meaning on a small screen, and tokens keep text readable on every field |
| 2026-12-07 | Time from the device (`ck.now`, `ck.tick`), frozen by a seed's `at` | Time passed in by Muse each turn | The clock is the one live source a widget has offline; freezing it keeps previews and the gallery the same on every run |
| 2026-12-07 | Agent-facing rules as Agent Skills: a short `AGENTS.md` and one `skills/<job>/SKILL.md` per job | One long docs folder | Coding agents already load skills by name and description, so the rules reach the agent without a developer pointing at them |
| 2026-12-07 | A codebook picks the component from the kind of information, with a column for voice, the Charm and the phone | A plain list of components | A list lets each agent invent its own screens; a codebook makes every widget read the same way, adapted from openagent's `show` skill |
| 2026-12-07 | Status read by shape first, color second | Color-coded status | A dim OLED in daylight and a colorblind person both lose color |
| 2026-12-07 | Node, with no dependencies, run with `npx charm-kit` | Python; no tool at all, only a preview page | Widgets are HTML and JavaScript, so one language covers the tools, the components and the syntax check; `npx` is how web developers and their agents already run tools; without a command, an agent has no check to run |
| 2026-12-07 | Everything runs on the developer's computer; the developer hands the built widget to their own Muse | A public URL Muse fetches; a private GitHub repo read through GitHub's MCP server | A public URL reaches people before the developer is done; the GitHub route needs a second account and a connector in Muse |
| 2026-12-07 | Works with only a Charm and a Muse account; an Android phone over adb is an optional shortcut | Requiring a phone, a tunnel or a connector | Most developers have none of these |
| 2026-12-07 | Stays local and unpublished until its author says so | Publishing now | The kit is young |
