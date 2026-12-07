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

3. The widget shows in the chat on the phone and on the Charm. Muse renders it as written only if nothing was retyped: never type a widget through a keyboard, since autocorrect changes code.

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

A developer with Muse on an Android phone and `adb` can skip the hand-over: `charm-kit phone show widget.txt` shares the file into Muse and prints the reply, and `charm-kit phone shot` saves the phone's screen. This is a shortcut for testing. Nothing in a widget may depend on it.
