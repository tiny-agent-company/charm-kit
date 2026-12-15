---
name: deliver-to-muse
description: How a built widget reaches Muse and the Charm, how Muse moves it to the next turn, and how to hear back. Load before handing a widget to Muse.
---

# deliver-to-muse

Everything before this step runs on the developer's computer. Nothing leaves it until the developer hands the built line to their own Muse.

## Hand it over

1. `charm-kit build widget.html > widget.txt`. The file is one line of ASCII.
2. The developer attaches `widget.txt` (the file itself) to a Muse message that says:

   > Render this as an inline HTML widget, exactly as written. Change nothing.

   When you ask the developer to do this, name the file and say to attach it: "Attach widget.txt (the file) to your Muse message." Don't write "the file or paste it" or "the widget": they read as an invitation to copy the text.

3. The widget shows in the thread the message went to, in the Muse app, and on the Charm when the Charm has that thread open (see "Which thread the Charm shows"). Muse renders it as written only if nothing was retyped: never type a widget through a keyboard, since autocorrect changes code.

## Which thread the Charm shows

Muse keeps a main chat and side chats, and the Charm shows one of them at a time. A widget drawn in another thread never reaches the Charm, though the Muse app shows it.

- **The Charm picks its own thread.** Pan left from a chat on the Charm to reach its THREADS screen: the main chat, then each side chat by name, and a + that starts a new one. Tap a thread to open it.
- **The thread stays open.** The Charm keeps the thread it was left on, across calls and days, until someone picks another. Typing in the main chat on the phone doesn't move it.
- **Voice goes to that thread.** Each voice call on the Charm is sent to the thread the Charm has open, and every turn of the call stays there. Muse answers in that thread, and a widget it draws there shows on the Charm.
- **A tap stays in its thread.** A tap on an option row on the Charm is sent to the thread the Charm has open, and Muse answers there.
- **A reminder lands where it was set.** A message Muse sends on its own, such as a reminder, lands in the thread it was set from, whichever thread the phone or the Charm has open. The Charm neither lights up nor buzzes for it, even when it lands in the thread the Charm shows.
- **A share always lands in the main chat.** `charm-kit phone show` and `phone say` use Android's share sheet, which Muse sends to the main chat even while the phone has a side chat open.
- **Nothing tells you which one is open.** The Muse app doesn't show which thread the Charm has open, and Muse's own active-chat setting can name the main chat while the Charm sits on a side chat. To find out, look at the Charm, or ask Muse which chat your last Charm turn landed in.

Before handing a widget over, send it into the thread the Charm shows, or have the developer open the main chat on the Charm first. When a widget renders on the phone and not on the Charm, check the thread before anything else.


## The next turn

Muse can read a widget's state but cannot change a widget already in the chat. To move on:

- The person says what they want, such as "next" or "check out".
- Muse reads the current widget's state, works out the next one, and renders the same widget again with a new seed: `<script>var CK_SEED = {...};</script>` before the rest, and `turn` one higher.
- The older widget dims itself ([state](../state/SKILL.md), "Turns").

Tell Muse this once, in the same message as the first widget, so it knows how to seed later turns.

## A glance with a store behind it

A glance whose data lives somewhere else reaches the Charm the same way as any widget, as a widget Muse draws in a thread. Where the data lives decides who reads it.

**From a connector.** A server built with `glanceTools` (see [MCP servers](../../docs/mcp-servers.md)) gives Muse `show_glance` and `glance_act`. Tell Muse once, in the message that connects it:

> To show my errands, call show_glance with name errands and render what it returns exactly as written. When I change the list, such as "add stamps" or "2 is done", call glance_act with that change and render what it returns. If glance_act says the change was kept, don't make it again.

`charm-kit connect URL` prints that message for any server built with the kit, widgets and glances alike. Two things the person sees the first time (seen 2026-12-15):

- Muse keeps a custom server's key in its own form, not in the address. When it shows the form, paste the key `connect` printed.
- Muse asks the person to approve each call to a custom server, with "Allow for this task" or "Always allow this site". Until they pick always, a glance changed by voice on the Charm waits for a tap on the phone.

Each glance ends on "As of" and the time its data was read, and dims once that is older than the server's ttl. A glance on the Charm never fetches anything itself, so a fresh one comes only from the next call.

**From a Muse space.** A space is an app Muse runs on its own servers, with storage of its own. It can be a glance's store, wired from Muse's side, since a space can't call your connector: a space takes only connectors from Muse's own list, never a custom one.

1. Have Muse give the space an action that returns its data as `{ version, asOf, ttl, data }`, the `ck.glance/1` shape.
2. Tell Muse: "To show the glance, run the space's state action and render the widget with what it returns as its seed, under ckGlance, beside the data."
3. A change goes to the space through its own actions, and Muse draws the glance again from the state action.

What a space does on the Charm today:

- A tap inside a space opened on the Charm saves to the space's storage, and the change is still there after the space is opened again. A tap in a widget in the chat saves nothing.
- A space's small widget view doesn't show on the Charm. Draw the glance in the chat instead.
- Nothing reaches a Charm whose screen is off: a notice to it times out. The glance updates when the person next asks.

## Hearing back

- Ask Muse to read the widget's state aloud or as JSON: "What is the widget's state?"
- The Charm lights up only for messages Muse sends on its own. To be told when something is ready, ask Muse to message you when it is.

## With an Android phone

A developer with Muse on an Android phone and `adb` can skip the hand-over: `charm-kit phone show widget.txt` shares the file into Muse's main chat and prints the reply, and `charm-kit phone shot` saves the phone's screen. This is a shortcut for testing, and it reaches the Charm only while the Charm has the main chat open. Nothing in a widget may depend on it.
