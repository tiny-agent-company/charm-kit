# Voice install plan

Set up Charm Kit by saying one sentence to the Charm: "Set up Charm Kit by Agentcard." This is a plan for later. Nothing here is built yet.

## Why

Today the kit is set up by pasting the message from the README into Muse's main chat: a shell command and a page-long rule. Nobody can say that to the Charm. Updating is already spoken ("Update Charm Kit"), so setup is the one step that still needs the phone.

## How it works

1. The person says "Set up Charm Kit by Agentcard" on the Charm.
2. Muse searches the web for it and lands on one setup page, `agentcard.sh/charm-kit`.
3. The page gives Muse the setup steps as plain text: clone the newest release into `~/workspace/charm-kit` and save the lasting rule, the same two steps the README's message has.
4. Muse says what it will change, a folder and one rule, runs the steps, and answers in one line on the Charm.

The page is for agents first. A person who opens it in a browser reads a short explanation and the same steps.

## What makes the search land on our page

- One page on `agentcard.sh`, titled "Charm Kit by Agentcard".
- The GitHub repo's description, the README's first line and its setup section all say "Charm Kit by Agentcard" and link to the page.
- An Agentcard page that is already indexed links to it.
- A short address for when search fails: `agentcard.sh/charm`, so "Set up Charm Kit from agentcard dot sh slash charm" works too.

## The page

| Address | Gives |
|---|---|
| `/charm-kit` and `/charm` | The setup steps |
| `/charm-kit/update` | The update steps |
| `/charm-kit/remove` | The removal steps, keeping `~/workspace/widgets` |

- The steps install from `github.com/tiny-agent-company/charm-kit` only, at its newest release, never `main`.
- The text is built from the repo at each release, so it always matches the release it installs. A test checks it, just as the README's message is checked today.
- A static file, on the hosting `agentcard.sh` already uses. Nothing to run.

## Risks

- **Muse may not follow steps it read online.** It treats fetched text as data, and it may refuse or ask first. A yes on the Charm is fine. A refusal ends this plan, so it is the first test.
- **Search.** A new page takes time to be found, and Muse may land on the repo instead, so the repo's README sends Muse to the same steps.
- **Copies.** Anyone can publish a page with the same name, so the steps name the one repo they install from, and Muse says what it will change before it runs anything.

## Order of work

1. **Test on the Charm, before building anything.** Say "Set up Charm Kit by Agentcard" and record what Muse does with nothing to find. Then serve the setup text from a temporary HTTPS address and say "Set up Charm Kit from" that address, to learn whether Muse follows steps it read online.
2. **The page and its short address** on `agentcard.sh`, built from the repo at each release.
3. **The repo points at it:** the description, the README and its setup section.
4. **Test again on the Charm:** the spoken sentence, then "Update Charm Kit" and "Remove Charm Kit by Agentcard".

**Done when:** "Set up Charm Kit by Agentcard", said on a Charm with Muse set up and no kit installed, ends with the kit installed and a widget built with it on the Charm, with nothing typed.

## Open

- The page's address: `agentcard.sh/charm-kit`, or another place.
- Whether the README names the kit "Charm Kit by Agentcard".
