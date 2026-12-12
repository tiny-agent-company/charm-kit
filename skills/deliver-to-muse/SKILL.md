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

## Hearing back

- Ask Muse to read the widget's state aloud or as JSON: "What is the widget's state?"
- The Charm lights up only for messages Muse sends on its own. To be told when something is ready, ask Muse to message you when it is.

## With an Android phone

A developer with Muse on an Android phone and `adb` can skip the hand-over: `charm-kit phone show widget.txt` shares the file into Muse's main chat and prints the reply, and `charm-kit phone shot` saves the phone's screen. This is a shortcut for testing, and it reaches the Charm only while the Charm has the main chat open. Nothing in a widget may depend on it.
